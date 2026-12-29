import { useState } from "react";
import { Copy, Check, Play } from "lucide-react";
import { CLINICAL_FIELDS, PATIENT_PRESETS } from "../data/clinicalFields";
import { predictPatientSafe } from "../services/localInference";

const VALID_SAMPLE_JSON = JSON.stringify(PATIENT_PRESETS.high.values, null, 2);
const INVALID_SAMPLE_JSON = JSON.stringify(
  {
    age: 12,
    sex: 1,
    cp: 2,
    trtbps: 130,
  },
  null,
  2
);

export function ApiDocsView() {
  const [payloadText, setPayloadText] = useState(VALID_SAMPLE_JSON);
  const [apiStatus, setApiStatus] = useState<number | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [apiResponse, setApiResponse] = useState<string>("");
  const [running, setRunning] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:5001";

  const curlValid = `curl -X POST ${origin}/api/predict \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(PATIENT_PRESETS.high.values)}'`;

  const curlLocalFlask = `curl -X POST http://localhost:5001/predict \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(PATIENT_PRESETS.high.values)}'`;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  const runLiveTest = async () => {
    setRunning(true);
    const t0 = performance.now();
    try {
      let parsed: unknown;
      try {
        parsed = JSON.parse(payloadText);
      } catch {
        setApiStatus(400);
        setLatencyMs(Math.round(performance.now() - t0));
        setApiResponse(
          JSON.stringify(
            {
              error: "Syntaxe JSON invalide dans l'éditeur.",
              details: ["Vérifiez les accolades, guillemets et virgules."],
            },
            null,
            2
          )
        );
        return;
      }

      const res = await predictPatientSafe(parsed as Record<string, unknown>);
      setApiStatus(res.status);
      setLatencyMs(Math.round(performance.now() - t0));
      setApiResponse(JSON.stringify(res.data, null, 2));
    } catch (err) {
      setApiStatus(500);
      setLatencyMs(Math.round(performance.now() - t0));
      setApiResponse(
        JSON.stringify(
          { error: err instanceof Error ? err.message : String(err) },
          null,
          2
        )
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-mono text-slate-500">
          Étape 4 · Flask REST API · Joblib · Validation JSON · curl & Postman
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
          Documentation technique et testeur de l'API Flask
        </h1>
      </div>

      {/* Endpoints */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1.5">
          <div className="font-mono text-xs font-semibold text-sky-700">POST /predict</div>
          <h2 className="text-sm font-semibold text-slate-900">Prédiction clinique</h2>
          <p className="text-xs text-slate-600">
            Reçoit les 13 variables JSON, valide les bornes physiologiques et retourne la classe (0/1), la probabilité (%) et le niveau de risque.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1.5">
          <div className="font-mono text-xs font-semibold text-emerald-700">GET /health</div>
          <h2 className="text-sm font-semibold text-slate-900">État du service</h2>
          <p className="text-xs text-slate-600">
            Confirme que le serveur Flask est actif et que le pipeline Joblib est chargé en mémoire.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1.5">
          <div className="font-mono text-xs font-semibold text-slate-700">GET /model-info</div>
          <h2 className="text-sm font-semibold text-slate-900">Métriques & EDA</h2>
          <p className="text-xs text-slate-600">
            Retourne les statistiques descriptives, les performances des 4 modèles comparés et les résidus.
          </p>
        </div>
      </section>

      {/* Testeur interactif */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Testeur interactif en direct (POST /api/predict)
            </h2>
            <p className="text-xs text-slate-500">
              Modifiez le JSON ci-dessous pour tester une prédiction ou vérifier le rejet HTTP 400.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPayloadText(VALID_SAMPLE_JSON)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200 transition-colors cursor-pointer"
            >
              JSON valide
            </button>
            <button
              type="button"
              onClick={() => setPayloadText(INVALID_SAMPLE_JSON)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200 transition-colors cursor-pointer"
            >
              JSON invalide (Test 400)
            </button>
            <button
              type="button"
              onClick={runLiveTest}
              disabled={running}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-sky-600 rounded hover:bg-sky-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {running ? "Envoi..." : "Exécuter la requête"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-mono text-slate-500">CORPS JSON DE LA REQUÊTE</div>
            <textarea
              value={payloadText}
              onChange={(e) => setPayloadText(e.target.value)}
              rows={15}
              spellCheck={false}
              className="w-full p-3 font-mono text-xs bg-slate-900 text-slate-100 rounded-md border border-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono text-slate-500">
              <span>RÉPONSE DU SERVEUR FLASK</span>
              {apiStatus !== null && (
                <span className={apiStatus < 400 ? "text-emerald-700 font-semibold" : "text-rose-700 font-semibold"}>
                  HTTP {apiStatus} · {latencyMs} ms
                </span>
              )}
            </div>
            <pre className="w-full h-[292px] p-3 font-mono text-xs bg-slate-900 text-slate-100 rounded-md border border-slate-800 overflow-auto">
              {apiResponse || "Cliquez sur « Exécuter la requête » pour interroger l'API Flask."}
            </pre>
          </div>
        </div>
      </section>

      {/* Exemples curl et Postman */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <h2 className="text-lg font-semibold text-slate-900">
          Exemples d'appels avec curl et Postman
        </h2>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">
              1. Appel curl sur l'API déployée (ou Postman Body → raw → JSON)
            </span>
            <button
              type="button"
              onClick={() => copyText("curl-live", curlValid)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-slate-600 bg-slate-100 rounded hover:bg-slate-200 cursor-pointer"
            >
              {copiedKey === "curl-live" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === "curl-live" ? "Copié" : "Copier"}
            </button>
          </div>
          <pre className="p-3 bg-slate-900 text-slate-100 rounded-md text-xs font-mono overflow-x-auto">
            {curlValid}
          </pre>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">
              2. Appel curl en local sur le serveur Flask autonome (python3 app.py, port 5001)
            </span>
            <button
              type="button"
              onClick={() => copyText("curl-local", curlLocalFlask)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-slate-600 bg-slate-100 rounded hover:bg-slate-200 cursor-pointer"
            >
              {copiedKey === "curl-local" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === "curl-local" ? "Copié" : "Copier"}
            </button>
          </div>
          <pre className="p-3 bg-slate-900 text-slate-100 rounded-md text-xs font-mono overflow-x-auto">
            {curlLocalFlask}
          </pre>
        </div>
      </section>

      {/* Schéma d'entrée */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Schéma des 13 champs JSON attendus
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 px-2.5 text-left font-medium">Clé JSON</th>
                <th className="py-2 px-2.5 text-left font-medium">Libellé clinique</th>
                <th className="py-2 px-2.5 text-left font-medium">Type</th>
                <th className="py-2 px-2.5 text-left font-medium">Plage acceptée</th>
                <th className="py-2 px-2.5 text-left font-medium">Détails / Valeurs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {CLINICAL_FIELDS.map((f) => (
                <tr key={f.key}>
                  <td className="py-2 px-2.5 font-mono font-semibold text-slate-900">{f.key}</td>
                  <td className="py-2 px-2.5 text-slate-700">{f.label}</td>
                  <td className="py-2 px-2.5 font-mono text-slate-600">
                    {f.step === 1 ? "integer" : "float"}
                  </td>
                  <td className="py-2 px-2.5 font-mono tabular-nums text-slate-700">
                    [{f.min} ; {f.max}]
                  </td>
                  <td className="py-2 px-2.5 text-slate-500">{f.helpText}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
