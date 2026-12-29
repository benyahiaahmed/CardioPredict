import { spawn, execFile, type ChildProcess } from "child_process";
import express from "express";
import fs from "fs";
import os from "os";
import path from "path";
import { createServer as createViteServer } from "vite";

const PORT = 3000;
const FLASK_PORT = 5001;
const FLASK_URL = `http://127.0.0.1:${FLASK_PORT}`;
const ROOT_DIR = process.cwd();
const ML_DIR = path.join(ROOT_DIR, "ml_project");

interface RfTreeNode {
  f: number;
  t: number;
  l: number;
  r: number;
  p1: number;
}

interface RfExportBundle {
  model_name: string;
  version: string;
  feature_names: string[];
  trees: RfTreeNode[][];
}

const VALIDATION_RULES: Record<
  string,
  { isInt: boolean; min: number; max: number; label: string }
> = {
  age: { isInt: true, min: 18, max: 110, label: "Âge" },
  sex: { isInt: true, min: 0, max: 1, label: "Sexe (0=Femme, 1=Homme)" },
  cp: { isInt: true, min: 0, max: 3, label: "Douleur thoracique (0-3)" },
  trtbps: { isInt: true, min: 70, max: 250, label: "Pression artérielle au repos" },
  chol: { isInt: true, min: 100, max: 600, label: "Cholestérol sérique" },
  fbs: { isInt: true, min: 0, max: 1, label: "Glycémie à jeun > 120 mg/dl" },
  restecg: { isInt: true, min: 0, max: 2, label: "ECG au repos (0-2)" },
  thalachh: { isInt: true, min: 50, max: 230, label: "Fréquence cardiaque maximale" },
  exng: { isInt: true, min: 0, max: 1, label: "Angine d'effort (0/1)" },
  oldpeak: { isInt: false, min: 0.0, max: 10.0, label: "Dépression ST (oldpeak)" },
  slp: { isInt: true, min: 0, max: 2, label: "Pente du segment ST (0-2)" },
  caa: { isInt: true, min: 0, max: 4, label: "Vaisseaux majeurs (0-4)" },
  thall: { isInt: true, min: 0, max: 3, label: "Thalassémie (0-3)" },
};

const rfExport: RfExportBundle = JSON.parse(
  fs.readFileSync(path.join(ML_DIR, "model", "rf_model_export.json"), "utf-8")
);
const metricsSummary = JSON.parse(
  fs.readFileSync(path.join(ML_DIR, "model", "metrics_summary.json"), "utf-8")
);

let flaskProcess: ChildProcess | null = null;
let flaskReady = false;

function startFlaskServer() {
  if (flaskProcess) return;
  flaskProcess = spawn("python3", [path.join(ML_DIR, "app.py")], {
    cwd: ML_DIR,
    env: { ...process.env, FLASK_PORT: String(FLASK_PORT) },
    stdio: ["ignore", "pipe", "pipe"],
  });

  flaskProcess.stdout?.on("data", (data) => {
    const line = data.toString().trim();
    if (line) console.log(`[Flask] ${line}`);
  });

  flaskProcess.stderr?.on("data", (data) => {
    const line = data.toString().trim();
    if (line) console.log(`[Flask] ${line}`);
  });

  flaskProcess.on("exit", (code) => {
    console.log(`[Flask] exited with code ${code}`);
    flaskProcess = null;
    flaskReady = false;
  });
}

async function waitForFlask(retries = 20): Promise<boolean> {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(`${FLASK_URL}/health`);
      if (res.ok) {
        flaskReady = true;
        return true;
      }
    } catch {
      // Flask still starting or python dependencies unavailable
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  flaskReady = false;
  return false;
}

function runFallbackPredict(payload: Record<string, unknown>) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      status: 400,
      body: {
        error: "Requête JSON invalide.",
        details: ["Veuillez envoyer un objet JSON contenant les 13 variables cliniques."],
      },
    };
  }

  const errors: string[] = [];
  const cleaned: Record<string, number> = {};

  for (const [field, rule] of Object.entries(VALIDATION_RULES)) {
    const rawVal = payload[field];
    if (rawVal === undefined || rawVal === null || rawVal === "") {
      errors.push(`Champ obligatoire manquant : '${field}' (${rule.label}).`);
      continue;
    }
    if (typeof rawVal === "boolean") {
      errors.push(`Valeur invalide pour '${field}' : booléen non accepté.`);
      continue;
    }
    const numVal = Number(rawVal);
    if (Number.isNaN(numVal)) {
      errors.push(`'${field}' (${rule.label}) doit être une valeur numérique.`);
      continue;
    }
    if (rule.isInt && !Number.isInteger(numVal)) {
      errors.push(`'${field}' (${rule.label}) doit être un nombre entier.`);
      continue;
    }
    if (numVal < rule.min || numVal > rule.max) {
      errors.push(
        `'${field}' (${rule.label}) = ${numVal} est hors plage autorisée [${rule.min} ; ${rule.max}].`
      );
      continue;
    }
    cleaned[field] = numVal;
  }

  if (errors.length > 0) {
    return {
      status: 400,
      body: {
        error: "Validation des données cliniques échouée.",
        details: errors,
      },
    };
  }

  const vec = rfExport.feature_names.map((k) => cleaned[k]);
  let probSum = 0;
  for (const nodes of rfExport.trees) {
    let idx = 0;
    while (nodes[idx].l !== -1) {
      const node = nodes[idx];
      idx = vec[node.f] <= node.t ? node.l : node.r;
    }
    probSum += nodes[idx].p1;
  }
  const probHigh = probSum / rfExport.trees.length;
  const probLow = 1 - probHigh;
  const prediction = probHigh >= 0.5 ? 1 : 0;
  const riskLevel = probHigh >= 0.65 ? "Élevé" : probHigh >= 0.4 ? "Modéré" : "Faible";
  const label =
    prediction === 1
      ? "Risque élevé de crise cardiaque (output = 1)"
      : "Risque faible de crise cardiaque (output = 0)";

  const featureStats = metricsSummary.eda?.feature_stats || {};
  const featureImportances = metricsSummary.evaluation?.feature_importances || {};
  const clinicalFactors = rfExport.feature_names
    .map((col) => ({
      feature: col,
      label: featureStats[col]?.label || col,
      value: cleaned[col],
      dataset_median: featureStats[col]?.median ?? null,
      dataset_mean: featureStats[col]?.mean ?? null,
      importance: featureImportances[col] ?? 0,
    }))
    .sort((a, b) => b.importance - a.importance);

  return {
    status: 200,
    body: {
      prediction,
      label,
      risk_level: riskLevel,
      probability: Number(probHigh.toFixed(4)),
      probability_percent: Number((probHigh * 100).toFixed(2)),
      probabilities: {
        low_risk_0: Number(probLow.toFixed(4)),
        high_risk_1: Number(probHigh.toFixed(4)),
      },
      model_name: rfExport.model_name,
      model_version: rfExport.version,
      input_validated: cleaned,
      clinical_factors: clinicalFactors,
      timestamp: new Date().toISOString(),
    },
  };
}

async function proxyToFlaskWithFallback(
  req: express.Request,
  res: express.Response,
  targetPath: string
) {
  if (flaskReady) {
    try {
      const init: RequestInit = {
        method: req.method,
        headers: { "Content-Type": "application/json" },
      };
      if (req.method !== "GET" && req.method !== "HEAD") {
        init.body = JSON.stringify(req.body ?? {});
      }
      const upstream = await fetch(`${FLASK_URL}${targetPath}`, init);
      const text = await upstream.text();
      res.status(upstream.status);
      res.setHeader(
        "Content-Type",
        upstream.headers.get("content-type") || "application/json; charset=utf-8"
      );
      res.send(text);
      return;
    } catch {
      flaskReady = false;
    }
  }

  // Fallback exact sur les arbres exportés du modèle Random Forest si Flask n'est pas disponible
  if (targetPath === "/health") {
    res.status(200).json({
      status: "ok",
      model_loaded: true,
      model_name: rfExport.model_name,
      model_version: rfExport.version,
      features_count: rfExport.feature_names.length,
      runtime: "node-rf-fallback",
      timestamp: new Date().toISOString(),
    });
    return;
  }

  if (targetPath === "/model-info") {
    res.status(200).json(metricsSummary);
    return;
  }

  if (targetPath === "/predict") {
    const result = runFallbackPredict(req.body);
    res.status(result.status).json(result.body);
    return;
  }

  res.status(404).json({ error: "Endpoint inconnu." });
}

async function bootstrap() {
  startFlaskServer();
  await waitForFlask();
  console.log(`[Server] Flask prêt: ${flaskReady}`);

  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Proxy REST API vers Flask (avec fallback Node Random Forest identique)
  app.get("/api/health", (req, res) => proxyToFlaskWithFallback(req, res, "/health"));
  app.get("/api/model-info", (req, res) => proxyToFlaskWithFallback(req, res, "/model-info"));
  app.post("/api/predict", (req, res) => proxyToFlaskWithFallback(req, res, "/predict"));
  app.post("/predict", (req, res) => proxyToFlaskWithFallback(req, res, "/predict"));

  // Graphiques Seaborn / Matplotlib générés par train_model.py
  app.use("/charts", express.static(path.join(ML_DIR, "static", "charts")));

  // Rapport académique HTML prêt pour impression PDF
  app.get("/rapport", (_req, res) => {
    res.sendFile(path.join(ML_DIR, "rapport", "rapport_projet.html"));
  });

  // Export de l'archive .zip complète pour soumission Classroom
  app.get("/api/export-zip", (_req, res) => {
    const tmpZip = path.join(os.tmpdir(), `cardiopredict_ml_project_${Date.now()}.zip`);
    const pyScript = `
import os, zipfile, sys
src_dir = sys.argv[1]
out_zip = sys.argv[2]
with zipfile.ZipFile(out_zip, 'w', zipfile.ZIP_DEFLATED) as zf:
    for root, dirs, files in os.walk(src_dir):
        dirs[:] = [d for d in dirs if d != '__pycache__']
        for file in files:
            full_path = os.path.join(root, file)
            rel_path = os.path.relpath(full_path, os.path.dirname(src_dir))
            zf.write(full_path, rel_path)
`;
    execFile("python3", ["-c", pyScript, ML_DIR, tmpZip], (err) => {
      if (err || !fs.existsSync(tmpZip)) {
        res.status(500).json({ error: "Échec de la création de l'archive .zip." });
        return;
      }
      res.download(tmpZip, "Mini_Projet_ML_Prediction_Crise_Cardiaque.zip", () => {
        fs.unlink(tmpZip, () => {});
      });
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Serveur CardioPredict prêt sur http://0.0.0.0:${PORT}`);
  });
}

process.on("SIGINT", () => {
  flaskProcess?.kill();
  process.exit(0);
});
process.on("SIGTERM", () => {
  flaskProcess?.kill();
  process.exit(0);
});

bootstrap();
