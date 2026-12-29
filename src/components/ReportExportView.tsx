import { Download, Printer } from "lucide-react";
import { ModelInfoResponse } from "../types";

interface ReportExportViewProps {
  modelInfo: ModelInfoResponse | null;
}

export function ReportExportView({ modelInfo }: ReportExportViewProps) {
  const eda = modelInfo?.eda;
  const evaluation = modelInfo?.evaluation;

  return (
    <div className="space-y-8">
      <div className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-mono text-slate-500">
            Étape 6 · Livrable académique complet · Format PDF & Archive .zip
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
            Rapport final et export du projet
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Imprimer / Enregistrer en PDF
          </button>
          <a
            href="/api/export-zip"
            download="Mini_Projet_ML_Prediction_Crise_Cardiaque.zip"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-600 rounded-md hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            Télécharger le code + modèle (.zip)
          </a>
        </div>
      </div>

      {/* Contenu du rapport en 6 sections */}
      <article className="bg-white border border-slate-200 rounded-lg p-6 sm:p-10 space-y-8 max-w-4xl mx-auto">
        <header className="border border-slate-200 bg-slate-50/70 p-5 rounded-md space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600 border-b border-slate-200 pb-3">
            <div>
              <strong className="text-slate-900">Institut Supérieur d'Informatique du Kef</strong>
              <div>Département d'Informatique</div>
            </div>
            <div className="sm:text-center">
              <strong className="text-slate-900">Matière : Machine Learning</strong>
              <div>Enseignante : Raouia BOUABDALLAH</div>
            </div>
            <div className="sm:text-right">
              <strong className="text-slate-900">Filière L3</strong>
              <div>AU : 2025-2026</div>
            </div>
          </div>
          <div className="text-center pt-1">
            <h2 className="text-xl font-bold text-slate-900">
              Mini-Projet Machine Learning : Prédiction de Crise Cardiaque
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Construction, Évaluation et Déploiement d'un Modèle avec API Flask et Application Web
            </p>
          </div>
        </header>

        <section className="space-y-2.5">
          <h3 className="text-base font-bold text-sky-800 border-b border-slate-200 pb-1.5">
            1. Introduction et objectif du projet
          </h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            Les maladies cardiovasculaires représentent la première cause de mortalité mondiale. Ce mini-projet a pour objectif de concevoir un système complet de Machine Learning permettant d'estimer le risque de crise cardiaque d'un patient à partir de 13 paramètres cliniques courants, depuis l'exploration statistique des données jusqu'au déploiement d'une API REST Python (Flask) connectée à une interface web en français.
          </p>
        </section>

        <section className="space-y-3">
          <h3 className="text-base font-bold text-sky-800 border-b border-slate-200 pb-1.5">
            2. Description du jeu de données
          </h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            Le jeu de données principal (<code>heart.csv</code>) comprend{" "}
            <strong className="font-mono tabular-nums">{eda?.raw_rows ?? 303}</strong> observations et{" "}
            <strong>14 colonnes</strong> (13 variables explicatives + la cible binaire <code>output</code>). L'audit révèle{" "}
            <strong>0 valeur manquante</strong> et <strong>{eda?.duplicates_removed ?? 1} doublon exact</strong>, supprimé afin d'obtenir{" "}
            <strong className="font-mono tabular-nums">{eda?.clean_rows ?? 302}</strong> dossiers uniques (
            <span className="font-mono tabular-nums">{eda?.target_distribution["1"] ?? 164}</span> patients à risque élevé,{" "}
            <span className="font-mono tabular-nums">{eda?.target_distribution["0"] ?? 138}</span> à risque faible). Le fichier secondaire{" "}
            <code>o2Saturation.csv</code> (3 586 mesures univariées de SpO2 sans identifiant patient) est documenté séparément mais écarté de l'apprentissage supervisé.
          </p>
          <p className="text-sm text-slate-700 leading-relaxed">
            L'analyse de corrélation met en évidence les variables les plus corrélées avec la cible :{" "}
            <code>cp</code> (+0,4321), <code>thalachh</code> (+0,4200), <code>slp</code> (+0,3439), ainsi que les corrélations négatives{" "}
            <code>exng</code> (-0,4356), <code>oldpeak</code> (-0,4291), <code>caa</code> (-0,4090) et <code>thall</code> (-0,3431).
          </p>
          <div className="border border-slate-200 rounded p-2 bg-slate-50">
            <img
              src="/charts/01_correlation_heatmap.png"
              alt="Matrice de corrélation"
              referrerPolicy="no-referrer"
              className="w-full max-h-[380px] object-contain mx-auto"
            />
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-base font-bold text-sky-800 border-b border-slate-200 pb-1.5">
            3. Modélisation et justification du modèle choisi
          </h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            Les données ont été séparées de façon stratifiée en <strong>80 % apprentissage (241 patients)</strong> et{" "}
            <strong>20 % test (61 patients)</strong>, avec validation croisée stratifiée à 5 plis. Quatre algorithmes ont été comparés :{" "}
            <em>Random Forest</em>, <em>K-Nearest Neighbors (KNN, k=11)</em>, <em>Arbre de Décision (entropy, max_depth=5)</em> et{" "}
            <em>Régression Logistique</em>.
          </p>
          <p className="text-sm text-slate-700 leading-relaxed">
            Le modèle <strong>Random Forest</strong> (<code>n_estimators=100, max_depth=3</code>) a été retenu car il maximise la stabilité en validation croisée (<strong>84,24 %</strong>) et l'aire sous la courbe ROC (<strong>0,9134</strong>), tout en réduisant le risque de sur-apprentissage sur un échantillon de 302 patients.
          </p>
        </section>

        <section className="space-y-3">
          <h3 className="text-base font-bold text-sky-800 border-b border-slate-200 pb-1.5">
            4. Évaluation du modèle et interprétation
          </h3>
          {evaluation && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border border-slate-200">
                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-200">
                    <th className="py-2 px-2.5 text-left">Modèle</th>
                    <th className="py-2 px-2.5 text-right">CV (5-fold)</th>
                    <th className="py-2 px-2.5 text-right">Exactitude</th>
                    <th className="py-2 px-2.5 text-right">Précision</th>
                    <th className="py-2 px-2.5 text-right">Rappel</th>
                    <th className="py-2 px-2.5 text-right">F1-Score</th>
                    <th className="py-2 px-2.5 text-right">ROC-AUC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                  {evaluation.models_comparison.map((m) => (
                    <tr key={m.name} className={m.name === evaluation.selected_model ? "bg-sky-50/70 font-semibold" : ""}>
                      <td className="py-2 px-2.5 font-sans text-slate-900">{m.name}</td>
                      <td className="py-2 px-2.5 text-right">{(m.cv_accuracy_mean * 100).toFixed(2)}%</td>
                      <td className="py-2 px-2.5 text-right">{(m.test_accuracy * 100).toFixed(2)}%</td>
                      <td className="py-2 px-2.5 text-right">{(m.precision * 100).toFixed(2)}%</td>
                      <td className="py-2 px-2.5 text-right">{(m.recall * 100).toFixed(2)}%</td>
                      <td className="py-2 px-2.5 text-right">{(m.f1_score * 100).toFixed(2)}%</td>
                      <td className="py-2 px-2.5 text-right">{m.roc_auc.toFixed(3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-sm text-slate-700 leading-relaxed">
            Sur le jeu de test (61 patients), le Random Forest obtient un <strong>rappel de 93,94 %</strong> (31 vrais positifs sur 33 cas, soit seulement 2 faux négatifs) et un <strong>F1-score de 84,93 %</strong>. L'analyse du graphique résiduel (<code>y_réel - P_prédit</code>) montre que la grande majorité des observations se situe dans la zone de confiance <code>[-0,5 ; +0,5]</code>.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded p-2 bg-slate-50">
              <img
                src="/charts/04_confusion_roc.png"
                alt="Matrice de confusion et courbes ROC"
                referrerPolicy="no-referrer"
                className="w-full h-auto object-contain"
              />
            </div>
            <div className="border border-slate-200 rounded p-2 bg-slate-50">
              <img
                src="/charts/05_residuals_feature_importance.png"
                alt="Graphique résiduel et importance des variables"
                referrerPolicy="no-referrer"
                className="w-full h-auto object-contain"
              />
            </div>
          </div>
        </section>

        <section className="space-y-2.5">
          <h3 className="text-base font-bold text-sky-800 border-b border-slate-200 pb-1.5">
            5. Déploiement du modèle (API Flask + Application Web)
          </h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            Le modèle entraîné est sérialisé avec Joblib (<code>ml_project/model/heart_model.joblib</code>) et servi par l'API Flask (<code>ml_project/app.py</code>) via <code>POST /predict</code>, <code>GET /health</code> et <code>GET /model-info</code>. Les 13 champs d'entrée sont validés côté client et côté serveur (types et bornes cliniques). L'application web en français communique avec l'API via <code>fetch()</code> et affiche la probabilité, le niveau de risque et les messages d'erreur éventuels.
          </p>
        </section>

        <section className="space-y-2.5">
          <h3 className="text-base font-bold text-sky-800 border-b border-slate-200 pb-1.5">
            6. Conclusion et pistes d'amélioration
          </h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            L'ensemble des étapes demandées (EDA, modélisation, évaluation, API Flask, interface web et rapport) a été mené à terme de manière reproductible. Pour aller plus loin, on pourra élargir la cohorte d'entraînement sur plusieurs centres hospitaliers, intégrer des valeurs SHAP pour l'explicabilité individuelle et ajuster le seuil décisionnel selon le protocole médical.
          </p>
        </section>
      </article>
    </div>
  );
}
