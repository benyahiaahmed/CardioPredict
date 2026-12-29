# Mini-Projet Machine Learning : Prédiction de Crise Cardiaque

**Établissement :** Institut Supérieur d'Informatique du Kef (ISI Kef)  
**Filière :** L3 Informatique — Année Universitaire 2025-2026  
**Matière :** Machine Learning — Enseignante : Raouia BOUABDALLAH

---

## Structure du projet

```text
ml_project/
├── data/
│   ├── heart.csv                # Jeu de données clinique principal (303 dossiers, 14 colonnes)
│   └── o2Saturation.csv         # Série secondaire de saturation en oxygène (3586 mesures)
├── model/
│   ├── heart_model.joblib       # Modèle Random Forest entraîné et sérialisé avec Joblib
│   └── metrics_summary.json     # Métriques EDA, comparaison des modèles, matrice de confusion et résidus
├── static/charts/               # Graphiques générés par Seaborn et Matplotlib
├── web/                         # Application web autonome HTML/CSS/JS connectée à l'API Flask
│   ├── index.html
│   ├── style.css
│   └── app.js
├── rapport/
│   ├── rapport_projet.md        # Rapport complet en 6 sections (Markdown)
│   └── rapport_projet.html      # Rapport mis en page prêt à imprimer en PDF
├── train_model.py               # Script complet : EDA, graphiques, entraînement, évaluation et sauvegarde
├── app.py                       # Serveur API REST Flask (/predict, /health, /model-info)
└── requirements.txt             # Dépendances Python
```

---

## 1. Installation et entraînement du modèle

```bash
pip install -r requirements.txt
python3 train_model.py
```

Le script génère les 5 figures Seaborn/Matplotlib dans `static/charts/`, compare 4 algorithmes (`Random Forest`, `KNN`, `Arbre de Décision`, `Régression Logistique`) et sauvegarde le modèle retenu dans `model/heart_model.joblib`.

---

## 2. Lancement de l'API Flask

```bash
python3 app.py
```

Par défaut, l'API écoute sur `http://localhost:5000` (configurable via `FLASK_PORT`).

---

## 3. Documentation de l'API & Tests (`curl` / Postman)

### Vérifier l'état de l'API (`GET /health`)

```bash
curl -X GET http://localhost:5000/health
```

### Envoyer une prédiction (`POST /predict`)

**Exemple `curl` (Patient à risque élevé) :**

```bash
curl -X POST http://localhost:5000/predict \
  -H "Content-Type: application/json" \
  -d '{
    "age": 54,
    "sex": 1,
    "cp": 2,
    "trtbps": 135,
    "chol": 240,
    "fbs": 0,
    "restecg": 1,
    "thalachh": 168,
    "exng": 0,
    "oldpeak": 0.4,
    "slp": 2,
    "caa": 0,
    "thall": 2
  }'
```

**Exemple de réponse JSON (200 OK) :**

```json
{
  "prediction": 1,
  "label": "Risque élevé de crise cardiaque (output = 1)",
  "risk_level": "Élevé",
  "probability": 0.8842,
  "probability_percent": 88.42,
  "model_name": "Random Forest",
  "model_version": "1.0.0"
}
```

**Test de validation d'erreur (`400 Bad Request`) :**

```bash
curl -X POST http://localhost:5000/predict \
  -H "Content-Type: application/json" \
  -d '{"age": 12, "sex": 1}'
```
