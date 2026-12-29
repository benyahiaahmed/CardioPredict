# -*- coding: utf-8 -*-
"""
API REST Flask — Prédiction de Crise Cardiaque
Mini-Projet Machine Learning — ISI Kef (Filière L3, AU 2025-2026)

Endpoints :
- GET  /            : Sert l'interface web HTML/CSS/JS autonome (dossier web/)
- GET  /health      : Vérification de l'état de l'API et du modèle chargé
- GET  /model-info  : Métriques d'entraînement, schéma des variables et résultats EDA
- POST /predict     : Prédiction du risque de crise cardiaque à partir d'un JSON patient
"""

import json
import os
from datetime import datetime, timezone
import joblib
import pandas as pd
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "model", "heart_model.joblib")
METRICS_PATH = os.path.join(BASE_DIR, "model", "metrics_summary.json")
WEB_DIR = os.path.join(BASE_DIR, "web")
CHARTS_DIR = os.path.join(BASE_DIR, "static", "charts")

app = Flask(__name__, static_folder="static")
CORS(app)

# Chargement du modèle sauvegardé et du résumé des métriques
model_bundle = joblib.load(MODEL_PATH)
pipeline = model_bundle["pipeline"]
MODEL_NAME = model_bundle.get("model_name", "Random Forest")
FEATURE_NAMES = model_bundle["feature_names"]
MODEL_VERSION = model_bundle.get("version", "1.0.0")

with open(METRICS_PATH, "r", encoding="utf-8") as f:
    METRICS_SUMMARY = json.load(f)

# Règles de validation clinique des 13 variables d'entrée
VALIDATION_RULES = {
    "age": {"type": int, "min": 18, "max": 110, "label": "Âge"},
    "sex": {"type": int, "min": 0, "max": 1, "label": "Sexe (0=Femme, 1=Homme)"},
    "cp": {"type": int, "min": 0, "max": 3, "label": "Douleur thoracique (0-3)"},
    "trtbps": {"type": int, "min": 70, "max": 250, "label": "Pression artérielle au repos"},
    "chol": {"type": int, "min": 100, "max": 600, "label": "Cholestérol sérique"},
    "fbs": {"type": int, "min": 0, "max": 1, "label": "Glycémie à jeun > 120 mg/dl"},
    "restecg": {"type": int, "min": 0, "max": 2, "label": "ECG au repos (0-2)"},
    "thalachh": {"type": int, "min": 50, "max": 230, "label": "Fréquence cardiaque maximale"},
    "exng": {"type": int, "min": 0, "max": 1, "label": "Angine d'effort (0/1)"},
    "oldpeak": {"type": float, "min": 0.0, "max": 10.0, "label": "Dépression ST (oldpeak)"},
    "slp": {"type": int, "min": 0, "max": 2, "label": "Pente du segment ST (0-2)"},
    "caa": {"type": int, "min": 0, "max": 4, "label": "Vaisseaux majeurs (0-4)"},
    "thall": {"type": int, "min": 0, "max": 3, "label": "Thalassémie (0-3)"},
}


def validate_patient_payload(payload):
    if not isinstance(payload, dict):
        return None, ["Le corps de la requête doit être un objet JSON valide."]

    errors = []
    cleaned = {}

    for field, rule in VALIDATION_RULES.items():
        if field not in payload or payload[field] is None or payload[field] == "":
            errors.append(f"Champ obligatoire manquant : '{field}' ({rule['label']}).")
            continue

        raw_val = payload[field]
        if isinstance(raw_val, bool):
            errors.append(f"Valeur invalide pour '{field}' : booléen non accepté.")
            continue

        try:
            if rule["type"] is int:
                num_val = float(raw_val)
                if not num_val.is_integer():
                    errors.append(f"'{field}' ({rule['label']}) doit être un nombre entier.")
                    continue
                val = int(num_val)
            else:
                val = float(raw_val)
        except (TypeError, ValueError):
            errors.append(f"'{field}' ({rule['label']}) doit être une valeur numérique.")
            continue

        if val < rule["min"] or val > rule["max"]:
            errors.append(
                f"'{field}' ({rule['label']}) = {val} est hors plage autorisée [{rule['min']} ; {rule['max']}]."
            )
            continue

        cleaned[field] = val

    if errors:
        return None, errors
    return cleaned, []


@app.route("/", methods=["GET"])
def serve_web_index():
    return send_from_directory(WEB_DIR, "index.html")


@app.route("/web/<path:filename>", methods=["GET"])
def serve_web_static(filename):
    return send_from_directory(WEB_DIR, filename)


@app.route("/charts/<path:filename>", methods=["GET"])
def serve_charts(filename):
    return send_from_directory(CHARTS_DIR, filename)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "model_loaded": True,
        "model_name": MODEL_NAME,
        "model_version": MODEL_VERSION,
        "features_count": len(FEATURE_NAMES),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }), 200


@app.route("/model-info", methods=["GET"])
def model_info():
    return jsonify(METRICS_SUMMARY), 200


@app.route("/predict", methods=["POST"])
def predict():
    payload = request.get_json(silent=True)
    if payload is None:
        return jsonify({
            "error": "Requête JSON invalide ou en-tête Content-Type: application/json manquant.",
            "details": ["Veuillez envoyer un objet JSON contenant les 13 variables cliniques."],
        }), 400

    cleaned, errors = validate_patient_payload(payload)
    if errors:
        return jsonify({
            "error": "Validation des données cliniques échouée.",
            "details": errors,
        }), 400

    input_df = pd.DataFrame([cleaned], columns=FEATURE_NAMES)
    prediction = int(pipeline.predict(input_df)[0])
    probabilities = pipeline.predict_proba(input_df)[0]
    prob_high_risk = float(probabilities[1])
    prob_low_risk = float(probabilities[0])

    if prob_high_risk >= 0.65:
        risk_level = "Élevé"
    elif prob_high_risk >= 0.40:
        risk_level = "Modéré"
    else:
        risk_level = "Faible"

    label = (
        "Risque élevé de crise cardiaque (output = 1)"
        if prediction == 1
        else "Risque faible de crise cardiaque (output = 0)"
    )

    # Contexte clinique par rapport aux médianes du jeu d'entraînement
    feature_stats = METRICS_SUMMARY.get("eda", {}).get("feature_stats", {})
    feature_importances = METRICS_SUMMARY.get("evaluation", {}).get("feature_importances", {})
    clinical_factors = []
    for col in FEATURE_NAMES:
        val = cleaned[col]
        stat = feature_stats.get(col, {})
        imp = feature_importances.get(col, 0.0)
        clinical_factors.append({
            "feature": col,
            "label": stat.get("label", col),
            "value": val,
            "dataset_median": stat.get("median"),
            "dataset_mean": stat.get("mean"),
            "importance": imp,
        })

    clinical_factors.sort(key=lambda item: item["importance"], reverse=True)

    return jsonify({
        "prediction": prediction,
        "label": label,
        "risk_level": risk_level,
        "probability": round(prob_high_risk, 4),
        "probability_percent": round(prob_high_risk * 100, 2),
        "probabilities": {
            "low_risk_0": round(prob_low_risk, 4),
            "high_risk_1": round(prob_high_risk, 4),
        },
        "model_name": MODEL_NAME,
        "model_version": MODEL_VERSION,
        "input_validated": cleaned,
        "clinical_factors": clinical_factors,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }), 200


if __name__ == "__main__":
    port = int(os.environ.get("FLASK_PORT", 5001))
    app.run(host="0.0.0.0", port=port, debug=False)
