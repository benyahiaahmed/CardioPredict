import { useState } from "react";
import { ModelInfoResponse } from "../types";

interface EdaModelsViewProps {
  modelInfo: ModelInfoResponse | null;
}

const CHARTS = [
  {
    src: "/charts/01_correlation_heatmap.png",
    title: "Matrice de corrélation (Seaborn Heatmap)",
    caption:
      "Corrélations positives marquées pour cp (+0.43), thalachh (+0.42) et slp (+0.34) ; corrélations négatives pour exng (-0.44), oldpeak (-0.43) et caa (-0.41).",
  },
  {
    src: "/charts/02_eda_distributions.png",
    title: "Distributions exploratoires et relation Âge / Fréquence cardiaque",
    caption:
      "Équilibre de la cible (54.3 % classe 1 vs 45.7 % classe 0) et séparation nette de thalachh et cp selon le risque cardiaque.",
  },
  {
    src: "/charts/03_eda_boxplots.png",
    title: "Boîtes à moustaches des variables continues discriminantes",
    caption:
      "Comparaison des quartiles pour oldpeak, thalachh et age entre les patients à risque faible (0) et élevé (1).",
  },
  {
    src: "/charts/04_confusion_roc.png",
    title: "Matrice de confusion et courbes ROC comparatives",
    caption:
      "Sur les 61 patients de test, Random Forest obtient 31 VP, 19 VN, 9 FP et seulement 2 FN (Rappel 93.94 %, AUC = 0.913).",
  },
  {
    src: "/charts/05_residuals_feature_importance.png",
    title: "Graphique résiduel (y_réel - P_prédit) et importance des variables",
    caption:
      "La majorité des résidus probabilistes se concentre dans [-0.5 ; +0.5]. Les variables cp, thall, caa et oldpeak dominent le modèle.",
  },
];

export function EdaModelsView({ modelInfo }: EdaModelsViewProps) {
  const [activeChart, setActiveChart] = useState(0);

  if (!modelInfo) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-sm text-slate-600">
        Chargement des statistiques et métriques depuis l'API Flask...
      </div>
    );
  }

  const { eda, evaluation } = modelInfo;

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-mono text-slate-500">
          Étapes 1 à 3 · Pandas · Seaborn · Matplotlib · Scikit-learn
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
          Analyse exploratoire et évaluation des modèles
        </h1>
      </div>

      {/* Synthèse du jeu de données */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Observations nettoyées</div>
          <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
            {eda.clean_rows}
            <span className="text-xs font-normal text-slate-400 ml-1.5">/ {eda.raw_rows}</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {eda.duplicates_removed} doublon exact supprimé
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Variables & Qualité</div>
          <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
            {eda.num_features}
            <span className="text-xs font-normal text-slate-400 ml-1.5">cliniques</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {eda.missing_values_total} valeur manquante
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Répartition cible (output)</div>
          <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
            {eda.target_distribution["1"]}
            <span className="text-xs font-normal text-slate-400 ml-1.5">
              vs {eda.target_distribution["0"]}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            54.3 % classe 1 · 45.7 % classe 0
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Découpage Train / Test</div>
          <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
            {evaluation.split.train_size}
            <span className="text-xs font-normal text-slate-400 ml-1.5">
              / {evaluation.split.test_size}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            80 % / 20 % stratifié · 5-Fold CV
          </div>
        </div>
      </section>

      {/* Note sur o2Saturation.csv */}
      {eda.o2_saturation?.rows && (
        <section className="bg-slate-100/80 border border-slate-200 rounded-lg p-4 text-xs text-slate-700 leading-relaxed">
          <strong className="text-slate-900">Audit du fichier compagnon o2Saturation.csv :</strong>{" "}
          {eda.o2_saturation.rows} mesures univariées de SpO2 (min{" "}
          <span className="font-mono tabular-nums">{eda.o2_saturation.min}%</span>, moyenne{" "}
          <span className="font-mono tabular-nums">{eda.o2_saturation.mean}%</span>, max{" "}
          <span className="font-mono tabular-nums">{eda.o2_saturation.max}%</span>).{" "}
          {eda.o2_saturation.note}
        </section>
      )}

      {/* Tableau comparatif des modèles */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Comparaison des modèles de classification
            </h2>
            <p className="text-xs text-slate-500">
              Modèle retenu pour le déploiement : <strong className="text-sky-700">{evaluation.selected_model}</strong>
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 px-3 text-left font-medium">Modèle</th>
                <th className="py-2.5 px-3 text-right font-medium">CV (5-fold)</th>
                <th className="py-2.5 px-3 text-right font-medium">Exactitude Test</th>
                <th className="py-2.5 px-3 text-right font-medium">Précision</th>
                <th className="py-2.5 px-3 text-right font-medium">Rappel</th>
                <th className="py-2.5 px-3 text-right font-medium">F1-Score</th>
                <th className="py-2.5 px-3 text-right font-medium">ROC-AUC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {evaluation.models_comparison.map((m) => {
                const isSelected = m.name === evaluation.selected_model;
                return (
                  <tr key={m.name} className={isSelected ? "bg-sky-50/70" : ""}>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">
                        {m.name} {isSelected ? "· Retenu" : ""}
                      </div>
                      <div className="text-xs font-mono text-slate-500 mt-0.5">{m.params}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {(m.cv_accuracy_mean * 100).toFixed(2)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {(m.test_accuracy * 100).toFixed(2)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {(m.precision * 100).toFixed(2)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {(m.recall * 100).toFixed(2)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {(m.f1_score * 100).toFixed(2)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-sky-700">
                      {m.roc_auc.toFixed(3)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Galerie des graphiques générés par Seaborn / Matplotlib */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Visualisations Seaborn & Matplotlib générées
            </h2>
            <p className="text-xs text-slate-500">
              Figures produites directement par train_model.py et incluses dans le rapport PDF.
            </p>
          </div>
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-md">
            {CHARTS.map((c, idx) => (
              <button
                key={c.src}
                type="button"
                onClick={() => setActiveChart(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeChart === idx
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Figure {idx + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-slate-200 rounded-md p-4 bg-slate-50/50 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">{CHARTS[activeChart].title}</h3>
          <div className="bg-white border border-slate-200 rounded p-2 flex justify-center">
            <img
              src={CHARTS[activeChart].src}
              alt={CHARTS[activeChart].title}
              referrerPolicy="no-referrer"
              className="max-h-[520px] w-auto object-contain"
            />
          </div>
          <p className="text-xs text-slate-600">{CHARTS[activeChart].caption}</p>
        </div>
      </section>

      {/* Dictionnaire et statistiques des 13 variables */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Statistiques descriptives et corrélations des 13 variables
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 px-2.5 text-left font-medium">Variable</th>
                <th className="py-2 px-2.5 text-left font-medium">Description</th>
                <th className="py-2 px-2.5 text-left font-medium">Type</th>
                <th className="py-2 px-2.5 text-right font-medium">Min</th>
                <th className="py-2 px-2.5 text-right font-medium">Moyenne</th>
                <th className="py-2 px-2.5 text-right font-medium">Médiane</th>
                <th className="py-2 px-2.5 text-right font-medium">Max</th>
                <th className="py-2 px-2.5 text-right font-medium">Corr. output</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.entries(eda.feature_stats).map(([col, st]) => {
                const corr = eda.correlations_with_output[col] ?? 0;
                return (
                  <tr key={col}>
                    <td className="py-2 px-2.5 font-mono font-semibold text-slate-900">{col}</td>
                    <td className="py-2 px-2.5 text-slate-700">{st.label}</td>
                    <td className="py-2 px-2.5 text-slate-500">{st.type}</td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums">{st.min}</td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums">{st.mean}</td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums">{st.median}</td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums">{st.max}</td>
                    <td
                      className={`py-2 px-2.5 text-right font-mono tabular-nums font-semibold ${
                        corr >= 0.3
                          ? "text-emerald-700"
                          : corr <= -0.3
                          ? "text-rose-700"
                          : "text-slate-600"
                      }`}
                    >
                      {corr > 0 ? `+${corr.toFixed(4)}` : corr.toFixed(4)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
