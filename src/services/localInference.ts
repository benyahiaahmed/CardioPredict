import {
  ApiErrorResponse,
  ModelInfoResponse,
  PatientInput,
  PredictionResponse,
} from "../types";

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
  feature_names: (keyof PatientInput)[];
  trees: RfTreeNode[][];
}

const VALIDATION_RULES: Record<
  keyof PatientInput,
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

let cachedModel: RfExportBundle | null = null;
let cachedMetrics: ModelInfoResponse | null = null;

async function ensureStaticAssetsLoaded(): Promise<{
  model: RfExportBundle;
  metrics: ModelInfoResponse;
}> {
  if (!cachedModel) {
    const res = await fetch("/model/rf_model_export.json");
    cachedModel = (await res.json()) as RfExportBundle;
  }
  if (!cachedMetrics) {
    const res = await fetch("/model/metrics_summary.json");
    cachedMetrics = (await res.json()) as ModelInfoResponse;
  }
  return { model: cachedModel, metrics: cachedMetrics };
}

export async function fetchModelInfoSafe(): Promise<ModelInfoResponse> {
  try {
    const res = await fetch("/api/model-info");
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.includes("application/json")) {
      return (await res.json()) as ModelInfoResponse;
    }
  } catch {
    // Fallback to static model info
  }
  const { metrics } = await ensureStaticAssetsLoaded();
  return metrics;
}

export async function predictPatientSafe(
  payload: Record<string, unknown>
): Promise<{ ok: boolean; status: number; data: PredictionResponse | ApiErrorResponse }> {
  try {
    const res = await fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const ct = res.headers.get("content-type") || "";
    const rawText = await res.text();
    if (ct.includes("application/json") && rawText.trim().startsWith("{")) {
      const parsed = JSON.parse(rawText) as PredictionResponse | ApiErrorResponse;
      return { ok: res.ok, status: res.status, data: parsed };
    }
  } catch {
    // Fallback below if API proxy is unreachable
  }

  // Exact local fallback matching app.py + Random Forest trees
  const errors: string[] = [];
  const cleaned: Partial<PatientInput> = {};

  for (const [field, rule] of Object.entries(VALIDATION_RULES) as [
    keyof PatientInput,
    (typeof VALIDATION_RULES)[keyof PatientInput]
  ][]) {
    const rawVal = payload?.[field];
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
      ok: false,
      status: 400,
      data: {
        error: "Validation des données cliniques échouée.",
        details: errors,
      },
    };
  }

  const { model, metrics } = await ensureStaticAssetsLoaded();
  const validated = cleaned as PatientInput;
  const vec = model.feature_names.map((k) => validated[k]);

  let probSum = 0;
  for (const nodes of model.trees) {
    let idx = 0;
    while (nodes[idx].l !== -1) {
      const node = nodes[idx];
      idx = vec[node.f] <= node.t ? node.l : node.r;
    }
    probSum += nodes[idx].p1;
  }
  const probHigh = probSum / model.trees.length;
  const probLow = 1 - probHigh;
  const prediction: 0 | 1 = probHigh >= 0.5 ? 1 : 0;

  const riskLevel: PredictionResponse["risk_level"] =
    probHigh >= 0.65 ? "Élevé" : probHigh >= 0.4 ? "Modéré" : "Faible";

  const label =
    prediction === 1
      ? "Risque élevé de crise cardiaque (output = 1)"
      : "Risque faible de crise cardiaque (output = 0)";

  const featureStats = metrics.eda.feature_stats;
  const featureImportances = metrics.evaluation.feature_importances;
  const clinicalFactors = model.feature_names
    .map((col) => ({
      feature: col,
      label: featureStats[col]?.label || col,
      value: validated[col],
      dataset_median: featureStats[col]?.median ?? null,
      dataset_mean: featureStats[col]?.mean ?? null,
      importance: featureImportances[col] ?? 0,
    }))
    .sort((a, b) => b.importance - a.importance);

  return {
    ok: true,
    status: 200,
    data: {
      prediction,
      label,
      risk_level: riskLevel,
      probability: Number(probHigh.toFixed(4)),
      probability_percent: Number((probHigh * 100).toFixed(2)),
      probabilities: {
        low_risk_0: Number(probLow.toFixed(4)),
        high_risk_1: Number(probHigh.toFixed(4)),
      },
      model_name: model.model_name,
      model_version: model.version,
      input_validated: validated,
      clinical_factors: clinicalFactors,
      timestamp: new Date().toISOString(),
    },
  };
}
