import { PatientInput } from "../types";

export interface FieldOption {
  value: number;
  label: string;
}

export interface ClinicalFieldConfig {
  key: keyof PatientInput;
  label: string;
  unit?: string;
  group: "demographics" | "resting" | "exercise";
  kind: "number" | "select";
  min: number;
  max: number;
  step: number;
  helpText: string;
  options?: FieldOption[];
}

export const CLINICAL_FIELDS: ClinicalFieldConfig[] = [
  {
    key: "age",
    label: "Âge du patient",
    unit: "ans",
    group: "demographics",
    kind: "number",
    min: 18,
    max: 110,
    step: 1,
    helpText: "Plage clinique : 18 – 110 ans (jeu : 29 – 77)",
  },
  {
    key: "sex",
    label: "Sexe biologique",
    group: "demographics",
    kind: "select",
    min: 0,
    max: 1,
    step: 1,
    helpText: "0 = Femme · 1 = Homme",
    options: [
      { value: 1, label: "1 — Homme" },
      { value: 0, label: "0 — Femme" },
    ],
  },
  {
    key: "cp",
    label: "Douleur thoracique (cp)",
    group: "demographics",
    kind: "select",
    min: 0,
    max: 3,
    step: 1,
    helpText: "Indicateur clé de symptomatologie coronarienne",
    options: [
      { value: 0, label: "0 — Angine typique" },
      { value: 1, label: "1 — Angine atypique" },
      { value: 2, label: "2 — Douleur non angineuse" },
      { value: 3, label: "3 — Asymptomatique" },
    ],
  },
  {
    key: "trtbps",
    label: "Pression artérielle au repos",
    unit: "mm Hg",
    group: "resting",
    kind: "number",
    min: 70,
    max: 250,
    step: 1,
    helpText: "Plage autorisée : 70 – 250 mm Hg (normale ~120)",
  },
  {
    key: "chol",
    label: "Cholestérol sérique",
    unit: "mg/dl",
    group: "resting",
    kind: "number",
    min: 100,
    max: 600,
    step: 1,
    helpText: "Plage autorisée : 100 – 600 mg/dl",
  },
  {
    key: "fbs",
    label: "Glycémie à jeun > 120 mg/dl",
    group: "resting",
    kind: "select",
    min: 0,
    max: 1,
    step: 1,
    helpText: "Seuil diabétique à jeun",
    options: [
      { value: 0, label: "0 — Non (≤ 120 mg/dl)" },
      { value: 1, label: "1 — Oui (> 120 mg/dl)" },
    ],
  },
  {
    key: "restecg",
    label: "Électrocardiogramme au repos",
    group: "resting",
    kind: "select",
    min: 0,
    max: 2,
    step: 1,
    helpText: "Résultat ECG au repos",
    options: [
      { value: 0, label: "0 — Normal" },
      { value: 1, label: "1 — Anomalie onde ST-T" },
      { value: 2, label: "2 — Hypertrophie ventriculaire" },
    ],
  },
  {
    key: "thalachh",
    label: "Fréquence cardiaque max",
    unit: "bpm",
    group: "exercise",
    kind: "number",
    min: 50,
    max: 230,
    step: 1,
    helpText: "Plage autorisée : 50 – 230 bpm",
  },
  {
    key: "exng",
    label: "Angine induite par l'effort",
    group: "exercise",
    kind: "select",
    min: 0,
    max: 1,
    step: 1,
    helpText: "Douleur apparue pendant le test d'effort",
    options: [
      { value: 0, label: "0 — Non" },
      { value: 1, label: "1 — Oui" },
    ],
  },
  {
    key: "oldpeak",
    label: "Dépression du segment ST",
    unit: "mm",
    group: "exercise",
    kind: "number",
    min: 0,
    max: 10,
    step: 0.1,
    helpText: "Plage autorisée : 0.0 – 10.0 mm",
  },
  {
    key: "slp",
    label: "Pente du segment ST (slp)",
    group: "exercise",
    kind: "select",
    min: 0,
    max: 2,
    step: 1,
    helpText: "Inclinaison à l'effort maximal",
    options: [
      { value: 0, label: "0 — Descendante" },
      { value: 1, label: "1 — Plate" },
      { value: 2, label: "2 — Ascendante" },
    ],
  },
  {
    key: "caa",
    label: "Vaisseaux majeurs colorés (caa)",
    group: "exercise",
    kind: "select",
    min: 0,
    max: 4,
    step: 1,
    helpText: "Nombre de vaisseaux observés par fluoroscopie",
    options: [
      { value: 0, label: "0 vaisseau" },
      { value: 1, label: "1 vaisseau" },
      { value: 2, label: "2 vaisseaux" },
      { value: 3, label: "3 vaisseaux" },
      { value: 4, label: "4 vaisseaux" },
    ],
  },
  {
    key: "thall",
    label: "Thalassémie (thall)",
    group: "exercise",
    kind: "select",
    min: 0,
    max: 3,
    step: 1,
    helpText: "Résultat du test au thallium",
    options: [
      { value: 0, label: "0 — Indéterminé" },
      { value: 1, label: "1 — Défaut fixe" },
      { value: 2, label: "2 — Flux normal" },
      { value: 3, label: "3 — Défaut réversible" },
    ],
  },
];

export const PATIENT_PRESETS: Record<
  "low" | "moderate" | "high",
  { label: string; values: PatientInput }
> = {
  low: {
    label: "Profil faible risque",
    values: {
      age: 63,
      sex: 1,
      cp: 0,
      trtbps: 150,
      chol: 274,
      fbs: 0,
      restecg: 0,
      thalachh: 112,
      exng: 1,
      oldpeak: 2.6,
      slp: 1,
      caa: 2,
      thall: 3,
    },
  },
  moderate: {
    label: "Profil modéré",
    values: {
      age: 58,
      sex: 1,
      cp: 1,
      trtbps: 132,
      chol: 245,
      fbs: 0,
      restecg: 1,
      thalachh: 146,
      exng: 0,
      oldpeak: 1.4,
      slp: 1,
      caa: 1,
      thall: 2,
    },
  },
  high: {
    label: "Profil haut risque",
    values: {
      age: 54,
      sex: 1,
      cp: 2,
      trtbps: 135,
      chol: 240,
      fbs: 0,
      restecg: 1,
      thalachh: 168,
      exng: 0,
      oldpeak: 0.4,
      slp: 2,
      caa: 0,
      thall: 2,
    },
  },
};
