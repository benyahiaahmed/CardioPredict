import React, { useState } from "react";
import { AlertCircle, CheckCircle2, RotateCcw, Activity } from "lucide-react";
import { CLINICAL_FIELDS, PATIENT_PRESETS } from "../data/clinicalFields";
import { predictPatientSafe } from "../services/localInference";
import { ApiErrorResponse, PatientInput, PredictionResponse } from "../types";
import { ClinicalRadarSvg } from "./ClinicalRadarSvg";

interface PredictionWorkspaceProps {
  initialPrediction: PredictionResponse | null;
}

const DEFAULT_INPUT: PatientInput = { ...PATIENT_PRESETS.high.values };

export function PredictionWorkspace({ initialPrediction }: PredictionWorkspaceProps) {
  const [formValues, setFormValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const [k, v] of Object.entries(DEFAULT_INPUT)) {
      init[k] = String(v);
    }
    return init;
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<ApiErrorResponse | null>(null);
  const [result, setResult] = useState<PredictionResponse | null>(initialPrediction);
  const [loading, setLoading] = useState(false);
  const [lastPayload, setLastPayload] = useState<PatientInput | null>(DEFAULT_INPUT);
  const [showJson, setShowJson] = useState(false);

  const numericPatient: PatientInput = (() => {
    const out = { ...DEFAULT_INPUT };
    for (const f of CLINICAL_FIELDS) {
      const parsed = Number(formValues[f.key]);
      if (!Number.isNaN(parsed)) {
        out[f.key] = parsed;
      }
    }
    return out;
  })();

  const handleFieldChange = (key: keyof PatientInput, value: string) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const applyPreset = (presetKey: "low" | "moderate" | "high") => {
    const preset = PATIENT_PRESETS[presetKey].values;
    const next: Record<string, string> = {};
    for (const [k, v] of Object.entries(preset)) {
      next[k] = String(v);
    }
    setFormValues(next);
    setFieldErrors({});
    setApiError(null);
    void submitPrediction(preset);
  };

  const handleReset = () => {
    const next: Record<string, string> = {};
    for (const [k, v] of Object.entries(DEFAULT_INPUT)) {
      next[k] = String(v);
    }
    setFormValues(next);
    setFieldErrors({});
    setApiError(null);
  };

  const validateLocally = (): { valid: boolean; payload?: PatientInput } => {
    const errors: Record<string, string> = {};
    const payload: Partial<PatientInput> = {};

    for (const field of CLINICAL_FIELDS) {
      const raw = formValues[field.key]?.trim() ?? "";
      if (raw === "") {
        errors[field.key] = "Champ requis";
        continue;
      }
      const num = Number(raw);
      if (Number.isNaN(num)) {
        errors[field.key] = "Nombre invalide";
        continue;
      }
      if (field.step === 1 && !Number.isInteger(num)) {
        errors[field.key] = "Entier attendu";
        continue;
      }
      if (num < field.min || num > field.max) {
        errors[field.key] = `Plage [${field.min} ; ${field.max}]`;
        continue;
      }
      payload[field.key] = num;
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return { valid: false };
    }
    return { valid: true, payload: payload as PatientInput };
  };

  const submitPrediction = async (overridePayload?: PatientInput) => {
    setApiError(null);
    let payloadToSend = overridePayload;
    if (!payloadToSend) {
      const check = validateLocally();
      if (!check.valid || !check.payload) return;
      payloadToSend = check.payload;
    }

    setLoading(true);
    setLastPayload(payloadToSend);
    try {
      const response = await predictPatientSafe(
        payloadToSend as unknown as Record<string, unknown>
      );
      if (!response.ok) {
        setApiError(response.data as ApiErrorResponse);
        return;
      }
      setResult(response.data as PredictionResponse);
    } catch (err) {
      setApiError({
        error: "Erreur de communication avec l'API Flask.",
        details: [err instanceof Error ? err.message : String(err)],
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitPrediction();
  };

  const groups: { id: "demographics" | "resting" | "exercise"; title: string }[] = [
    { id: "demographics", title: "01. Profil & Symptomatologie" },
    { id: "resting", title: "02. Paramètres Biologiques au Repos" },
    { id: "exercise", title: "03. Épreuve d'Effort & Angiographie" },
  ];

  const getRiskDisplay = (res: PredictionResponse) => {
    if (res.risk_level === "Élevé") {
      return {
        symbol: "✖",
        text: "Risque élevé",
        textColor: "text-rose-700",
        barColor: "bg-rose-600",
        borderColor: "border-rose-200",
        bgColor: "bg-rose-50/60",
      };
    }
    if (res.risk_level === "Modéré") {
      return {
        symbol: "▲",
        text: "Risque modéré",
        textColor: "text-amber-700",
        barColor: "bg-amber-500",
        borderColor: "border-amber-200",
        bgColor: "bg-amber-50/60",
      };
    }
    return {
      symbol: "●",
      text: "Risque faible",
      textColor: "text-emerald-700",
      barColor: "bg-emerald-600",
      borderColor: "border-emerald-200",
      bgColor: "bg-emerald-50/60",
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-mono text-slate-500">
            Module de dépistage cardiologique · API Flask POST /predict · 13 variables cliniques
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
            Prédiction du risque de crise cardiaque
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyPreset("low")}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {PATIENT_PRESETS.low.label}
          </button>
          <button
            type="button"
            onClick={() => applyPreset("moderate")}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {PATIENT_PRESETS.moderate.label}
          </button>
          <button
            type="button"
            onClick={() => applyPreset("high")}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {PATIENT_PRESETS.high.label}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Colonne gauche : Paramètres cliniques */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-6"
        >
          {groups.map((grp) => {
            const fields = CLINICAL_FIELDS.filter((f) => f.group === grp.id);
            return (
              <div key={grp.id} className="space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                  {grp.title}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fields.map((field) => {
                    const err = fieldErrors[field.key];
                    return (
                      <div key={field.key} className="flex flex-col gap-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <label
                            htmlFor={`field-${field.key}`}
                            className="text-xs font-medium text-slate-700"
                          >
                            {field.label}
                          </label>
                          {field.unit && (
                            <span className="text-[11px] font-mono text-slate-400">
                              {field.unit}
                            </span>
                          )}
                        </div>

                        {field.kind === "select" && field.options ? (
                          <select
                            id={`field-${field.key}`}
                            value={formValues[field.key]}
                            onChange={(e) => handleFieldChange(field.key, e.target.value)}
                            className={`w-full px-3 py-2 text-sm bg-white border rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600 ${
                              err ? "border-rose-500" : "border-slate-200"
                            }`}
                          >
                            {field.options.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id={`field-${field.key}`}
                            type="number"
                            min={field.min}
                            max={field.max}
                            step={field.step}
                            value={formValues[field.key]}
                            onChange={(e) => handleFieldChange(field.key, e.target.value)}
                            className={`w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600 ${
                              err ? "border-rose-500" : "border-slate-200"
                            }`}
                          />
                        )}

                        <div className="flex items-center justify-between text-[11px]">
                          <span className={err ? "text-rose-600 font-medium" : "text-slate-400"}>
                            {err || field.helpText}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Validation stricte des bornes côté client et côté serveur Flask.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-md hover:bg-sky-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Activity className="w-4 h-4" />
              {loading ? "Analyse en cours..." : "Analyser le patient"}
            </button>
          </div>
        </form>

        {/* Colonne droite : Résultat et visualisation clinique */}
        <div className="lg:col-span-5 space-y-6">
          {apiError && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 rounded-lg p-4 text-sm text-rose-900 space-y-1.5"
            >
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{apiError.error}</span>
              </div>
              {apiError.details && apiError.details.length > 0 && (
                <ul className="list-disc pl-5 text-xs text-rose-800 space-y-0.5">
                  {apiError.details.map((d, idx) => (
                    <li key={idx}>{d}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {result ? (
            (() => {
              const riskUi = getRiskDisplay(result);
              return (
                <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <span className="text-xs font-mono text-slate-500">
                      DIAGNOSTIC PRÉDIT · {result.model_name.toUpperCase()}
                    </span>
                    <span className={`text-xs font-semibold ${riskUi.textColor}`}>
                      {riskUi.symbol} {riskUi.text}
                    </span>
                  </div>

                  <div className={`p-4 rounded-md border ${riskUi.borderColor} ${riskUi.bgColor}`}>
                    <div className="flex items-baseline justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-600">Probabilité de risque cardiaque</div>
                        <div className="text-4xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                          {result.probability_percent.toFixed(1)}
                          <span className="text-base font-normal text-slate-500 ml-1">%</span>
                        </div>
                      </div>
                      <div className="text-right font-mono text-xs text-slate-600 tabular-nums">
                        <div>output = {result.prediction}</div>
                        <div>P(0) = {(result.probabilities.low_risk_0 * 100).toFixed(1)}%</div>
                        <div>P(1) = {(result.probabilities.high_risk_1 * 100).toFixed(1)}%</div>
                      </div>
                    </div>

                    <div className="mt-3 w-full h-2 bg-slate-200 rounded-sm overflow-hidden">
                      <div
                        className={`h-full ${riskUi.barColor} transition-all duration-300`}
                        style={{ width: `${Math.min(100, Math.max(2, result.probability_percent))}%` }}
                      />
                    </div>
                    <p className="text-sm font-medium text-slate-800 mt-3">{result.label}</p>
                  </div>

                  <div className="pt-1">
                    <h3 className="text-xs font-semibold text-slate-700 mb-3">
                      Calibration du profil par rapport à la cohorte
                    </h3>
                    <ClinicalRadarSvg patient={numericPatient} />
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <h3 className="text-xs font-semibold text-slate-700 mb-2">
                      Principaux facteurs observés (importance Gini)
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-1.5 text-left font-medium">Variable</th>
                            <th className="py-1.5 text-right font-medium">Patient</th>
                            <th className="py-1.5 text-right font-medium">Médiane</th>
                            <th className="py-1.5 text-right font-medium">Poids</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                          {result.clinical_factors.slice(0, 6).map((f) => (
                            <tr key={f.feature}>
                              <td className="py-1.5 font-sans text-slate-700">
                                <span className="font-mono text-slate-900 font-medium">{f.feature}</span>
                              </td>
                              <td className="py-1.5 text-right text-slate-900 font-semibold">
                                {f.value}
                              </td>
                              <td className="py-1.5 text-right text-slate-500">
                                {f.dataset_median ?? "—"}
                              </td>
                              <td className="py-1.5 text-right text-sky-700">
                                {(f.importance * 100).toFixed(1)}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowJson((v) => !v)}
                      className="text-xs font-medium text-sky-700 hover:text-sky-800 cursor-pointer"
                    >
                      {showJson ? "Masquer l'échange JSON Flask" : "Inspecter la requête et réponse JSON Flask"}
                    </button>
                    {showJson && (
                      <div className="mt-3 space-y-2">
                        <pre className="p-3 bg-slate-900 text-slate-100 rounded-md text-[11px] font-mono overflow-x-auto max-h-56">
                          {JSON.stringify(
                            {
                              endpoint: "POST /api/predict",
                              request: lastPayload,
                              response: {
                                prediction: result.prediction,
                                label: result.label,
                                risk_level: result.risk_level,
                                probability_percent: result.probability_percent,
                                model_name: result.model_name,
                              },
                            },
                            null,
                            2
                          )}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-500 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-slate-400" />
              <span>Initialisation de la prédiction clinique...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
