import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { PATIENT_PRESETS } from "./data/clinicalFields";
import { fetchModelInfoSafe, predictPatientSafe } from "./services/localInference";
import { ModelInfoResponse, PredictionResponse } from "./types";
import { PredictionWorkspace } from "./components/PredictionWorkspace";
import { EdaModelsView } from "./components/EdaModelsView";
import { ApiDocsView } from "./components/ApiDocsView";
import { ReportExportView } from "./components/ReportExportView";

type ActiveTab = "prediction" | "eda" | "api" | "rapport";

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: "prediction", label: "Prédiction" },
  { id: "eda", label: "Analyse & Modèles" },
  { id: "api", label: "API Flask" },
  { id: "rapport", label: "Rapport & Export" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("prediction");
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null);
  const [initialPrediction, setInitialPrediction] = useState<PredictionResponse | null>(null);

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [infoJson, predResult] = await Promise.all([
          fetchModelInfoSafe(),
          predictPatientSafe(PATIENT_PRESETS.high.values as unknown as Record<string, unknown>),
        ]);
        if (active) {
          setModelInfo(infoJson);
          if (predResult.ok) {
            setInitialPrediction(predResult.data as PredictionResponse);
          }
        }
      } catch {
        // Initial fetch handled gracefully by child views
      }
    }

    void loadInitialData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract : 3 zones strictes, 1 ligne */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1 : Wordmark simple sur une ligne */}
          <a
            href="#prediction"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab("prediction");
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            CardioPredict
          </a>

          {/* Zone 2 : 4 liens de navigation textuels */}
          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? "border-sky-600 text-slate-900"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3 : 1 action principale */}
          <div className="flex items-center shrink-0">
            <a
              href="/api/export-zip"
              download="Mini_Projet_ML_Prediction_Crise_Cardiaque.zip"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Exporter (.zip)
            </a>
          </div>
        </div>

        {/* Navigation mobile compacte (< md) */}
        <div className="md:hidden border-t border-slate-100 px-4 py-1.5 flex items-center gap-2 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-sky-50 text-sky-700"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-8">
        {activeTab === "prediction" && (
          <PredictionWorkspace
            key={initialPrediction ? "ready" : "loading"}
            initialPrediction={initialPrediction}
          />
        )}
        {activeTab === "eda" && <EdaModelsView modelInfo={modelInfo} />}
        {activeTab === "api" && <ApiDocsView />}
        {activeTab === "rapport" && <ReportExportView modelInfo={modelInfo} />}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-5 mt-8">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Mini-Projet Machine Learning · Institut Supérieur d'Informatique du Kef (ISI Kef) · Filière L3
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab("api")}
              className="hover:text-slate-800 cursor-pointer"
            >
              Documentation API
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("rapport")}
              className="hover:text-slate-800 cursor-pointer"
            >
              Rapport PDF
            </button>
            <a
              href="/api/export-zip"
              download="Mini_Projet_ML_Prediction_Crise_Cardiaque.zip"
              className="hover:text-slate-800"
            >
              Télécharger .zip
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
