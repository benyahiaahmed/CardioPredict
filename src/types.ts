export interface PatientInput {
  age: number;
  sex: number;
  cp: number;
  trtbps: number;
  chol: number;
  fbs: number;
  restecg: number;
  thalachh: number;
  exng: number;
  oldpeak: number;
  slp: number;
  caa: number;
  thall: number;
}

export interface ClinicalFactor {
  feature: keyof PatientInput;
  label: string;
  value: number;
  dataset_median: number | null;
  dataset_mean: number | null;
  importance: number;
}

export interface PredictionResponse {
  prediction: 0 | 1;
  label: string;
  risk_level: "Faible" | "Modéré" | "Élevé";
  probability: number;
  probability_percent: number;
  probabilities: {
    low_risk_0: number;
    high_risk_1: number;
  };
  model_name: string;
  model_version: string;
  input_validated: PatientInput;
  clinical_factors: ClinicalFactor[];
  timestamp: string;
}

export interface ApiErrorResponse {
  error: string;
  details?: string[];
}

export interface ModelMetricRecord {
  name: string;
  params: string;
  justification: string;
  cv_accuracy_mean: number;
  cv_accuracy_std: number;
  test_accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
  confusion_matrix: [[number, number], [number, number]];
}

export interface ResidualPoint {
  index: number;
  y_true: number;
  y_pred: number;
  prob: number;
  residual: number;
}

export interface ModelInfoResponse {
  eda: {
    raw_rows: number;
    clean_rows: number;
    duplicates_removed: number;
    num_features: number;
    missing_values_total: number;
    target_distribution: { "0": number; "1": number };
    o2_saturation: {
      rows: number;
      min: number;
      max: number;
      mean: number;
      note: string;
    };
    feature_stats: Record<
      string,
      {
        label: string;
        type: string;
        dtype: string;
        min: number;
        mean: number;
        median: number;
        max: number;
        std: number;
      }
    >;
    correlations_with_output: Record<string, number>;
  };
  evaluation: {
    split: {
      train_size: number;
      test_size: number;
      test_ratio: number;
      stratified: boolean;
      random_state: number;
    };
    selected_model: string;
    models_comparison: ModelMetricRecord[];
    feature_importances: Record<string, number>;
    residuals: ResidualPoint[];
    classification_report_text: string;
  };
}
