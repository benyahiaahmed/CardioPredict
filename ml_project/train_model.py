# -*- coding: utf-8 -*-
"""
Mini-Projet Machine Learning — Prédiction de Crise Cardiaque
Institut Supérieur d'Informatique du Kef — Filière L3 (AU 2025-2026)

Ce script exécute le pipeline complet et reproductible :
1. Chargement et inspection du jeu de données (heart.csv & o2Saturation.csv)
2. Prétraitement (détection des doublons, valeurs manquantes, séparation train/test)
3. Analyse exploratoire (EDA) et génération des graphiques Seaborn / Matplotlib
4. Entraînement et comparaison de modèles (KNN, Arbre de Décision, Régression Logistique, Random Forest)
5. Évaluation détaillée (Exactitude, Précision, Rappel, F1-score, ROC-AUC, matrice de confusion, graphique résiduel)
6. Sauvegarde du meilleur pipeline entraîné avec Joblib et export des métriques en JSON
"""

import json
import os
import joblib
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.neighbors import KNeighborsClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    roc_curve,
    confusion_matrix,
    classification_report,
)

# Configuration globale des graphiques Seaborn / Matplotlib
sns.set_theme(style="whitegrid", context="notebook")
plt.rcParams["figure.dpi"] = 150
plt.rcParams["savefig.bbox"] = "tight"
plt.rcParams["font.sans-serif"] = ["DejaVu Sans"]

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE_DIR, "data", "heart.csv")
O2_PATH = os.path.join(BASE_DIR, "data", "o2Saturation.csv")
MODEL_DIR = os.path.join(BASE_DIR, "model")
CHARTS_DIR = os.path.join(BASE_DIR, "static", "charts")

os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(CHARTS_DIR, exist_ok=True)

FEATURE_DESCRIPTIONS = {
    "age": {"label": "Âge (ans)", "type": "Continue (int)", "min": 29, "max": 77},
    "sex": {"label": "Sexe (1=Homme, 0=Femme)", "type": "Binaire", "min": 0, "max": 1},
    "cp": {"label": "Type de douleur thoracique (0-3)", "type": "Catégorielle ordinale", "min": 0, "max": 3},
    "trtbps": {"label": "Pression artérielle au repos (mm Hg)", "type": "Continue (int)", "min": 94, "max": 200},
    "chol": {"label": "Cholestérol sérique (mg/dl)", "type": "Continue (int)", "min": 126, "max": 564},
    "fbs": {"label": "Glycémie à jeun > 120 mg/dl (1=Oui)", "type": "Binaire", "min": 0, "max": 1},
    "restecg": {"label": "ECG au repos (0-2)", "type": "Catégorielle", "min": 0, "max": 2},
    "thalachh": {"label": "Fréquence cardiaque max atteinte (bpm)", "type": "Continue (int)", "min": 71, "max": 202},
    "exng": {"label": "Angine induite par l'exercice (1=Oui)", "type": "Binaire", "min": 0, "max": 1},
    "oldpeak": {"label": "Dépression du segment ST (mm)", "type": "Continue (float)", "min": 0.0, "max": 6.2},
    "slp": {"label": "Pente du segment ST (0-2)", "type": "Catégorielle ordinale", "min": 0, "max": 2},
    "caa": {"label": "Nombre de vaisseaux majeurs (0-4)", "type": "Discrète (int)", "min": 0, "max": 4},
    "thall": {"label": "Thalassémie (0-3)", "type": "Catégorielle", "min": 0, "max": 3},
}


def load_and_clean_data():
    df_raw = pd.read_csv(DATA_PATH)
    n_rows_raw, n_cols = df_raw.shape
    n_duplicates = int(df_raw.duplicated().sum())
    missing_counts = {col: int(val) for col, val in df_raw.isnull().sum().items()}

    # Suppression du doublon exact détecté lors de l'audit
    df = df_raw.drop_duplicates().reset_index(drop=True)

    # Audit du fichier secondaire o2Saturation.csv
    o2_info = {}
    if os.path.exists(O2_PATH):
        df_o2 = pd.read_csv(O2_PATH, header=None, names=["spo2"])
        o2_info = {
            "rows": int(len(df_o2)),
            "min": float(df_o2["spo2"].min()),
            "max": float(df_o2["spo2"].max()),
            "mean": round(float(df_o2["spo2"].mean()), 2),
            "note": "Série univariée de saturation en oxygène (3586 mesures sans identifiant patient), non alignable directement avec les 303 dossiers cliniques de heart.csv."
        }

    eda_summary = {
        "raw_rows": int(n_rows_raw),
        "clean_rows": int(len(df)),
        "duplicates_removed": n_duplicates,
        "num_features": int(n_cols - 1),
        "missing_values_total": int(sum(missing_counts.values())),
        "missing_by_column": missing_counts,
        "target_distribution": {
            "0": int((df["output"] == 0).sum()),
            "1": int((df["output"] == 1).sum()),
        },
        "o2_saturation": o2_info,
        "feature_stats": {},
        "correlations_with_output": {},
    }

    for col in df.columns:
        if col != "output":
            desc = df[col].describe()
            eda_summary["feature_stats"][col] = {
                "label": FEATURE_DESCRIPTIONS[col]["label"],
                "type": FEATURE_DESCRIPTIONS[col]["type"],
                "dtype": str(df[col].dtype),
                "min": round(float(desc["min"]), 2),
                "mean": round(float(desc["mean"]), 2),
                "median": round(float(desc["50%"]), 2),
                "max": round(float(desc["max"]), 2),
                "std": round(float(desc["std"]), 2),
            }

    corr_series = df.corr(numeric_only=True)["output"].drop("output").sort_values(ascending=False)
    eda_summary["correlations_with_output"] = {
        col: round(float(val), 4) for col, val in corr_series.items()
    }

    return df, eda_summary


def generate_eda_charts(df):
    # 1. Heatmap de corrélation Seaborn
    plt.figure(figsize=(11, 8.5))
    corr = df.corr(numeric_only=True)
    mask = np.triu(np.ones_like(corr, dtype=bool))
    sns.heatmap(
        corr,
        mask=mask,
        annot=True,
        fmt=".2f",
        cmap="RdBu_r",
        center=0,
        vmin=-0.6,
        vmax=0.6,
        square=True,
        linewidths=0.6,
        cbar_kws={"shrink": 0.8},
    )
    plt.title("Matrice de corrélation des variables cliniques (Seaborn)", fontsize=13, fontweight="bold", pad=14)
    plt.savefig(os.path.join(CHARTS_DIR, "01_correlation_heatmap.png"))
    plt.close()

    # 2. Distribution de la variable cible et des variables clés
    fig, axes = plt.subplots(2, 2, figsize=(12, 9))
    palette = {0: "#0284C7", 1: "#E11D48"}

    # Cible
    ax = axes[0, 0]
    counts = df["output"].value_counts().sort_index()
    bars = ax.bar(["Risque faible (0)", "Risque élevé (1)"], counts.values, color=["#0284C7", "#E11D48"], width=0.55)
    ax.set_title("Répartition de la variable cible (output)", fontweight="bold")
    ax.set_ylabel("Nombre de patients")
    for bar in bars:
        h = bar.get_height()
        ax.text(bar.get_x() + bar.get_width() / 2, h + 3, f"{int(h)} ({h/len(df)*100:.1f}%)", ha="center", fontsize=10, fontweight="bold")

    # Douleur thoracique (cp) vs output
    ax = axes[0, 1]
    sns.countplot(data=df, x="cp", hue="output", palette=palette, ax=ax)
    ax.set_title("Douleur thoracique (cp) selon le risque cardiaque", fontweight="bold")
    ax.set_xlabel("Type de douleur thoracique (0=Typique, 1=Atypique, 2=Non-angineuse, 3=Asympt.)")
    ax.set_ylabel("Effectif")
    ax.legend(title="Cible", labels=["Faible (0)", "Élevé (1)"])

    # Fréquence cardiaque max (thalachh) vs output
    ax = axes[1, 0]
    sns.kdeplot(data=df, x="thalachh", hue="output", fill=True, palette=palette, alpha=0.35, linewidth=2, ax=ax)
    ax.set_title("Distribution de la fréquence cardiaque max (thalachh)", fontweight="bold")
    ax.set_xlabel("Fréquence cardiaque maximale (bpm)")
    ax.set_ylabel("Densité")
    ax.legend(title="Cible", labels=["Risque élevé (1)", "Risque faible (0)"])

    # Âge vs thalachh avec couleur output
    ax = axes[1, 1]
    sns.scatterplot(data=df, x="age", y="thalachh", hue="output", palette=palette, alpha=0.8, s=55, ax=ax)
    ax.set_title("Relation Âge vs Fréquence cardiaque maximale", fontweight="bold")
    ax.set_xlabel("Âge (ans)")
    ax.set_ylabel("Fréquence cardiaque max (bpm)")
    ax.legend(title="Cible", labels=["Faible (0)", "Élevé (1)"])

    plt.tight_layout()
    plt.savefig(os.path.join(CHARTS_DIR, "02_eda_distributions.png"))
    plt.close()

    # 3. Boxplots des variables continues les plus corrélées
    fig, axes = plt.subplots(1, 3, figsize=(13, 4.5))
    for idx, (col, title) in enumerate([
        ("oldpeak", "Dépression ST (oldpeak)"),
        ("thalachh", "Fréquence max (thalachh)"),
        ("age", "Âge du patient (age)"),
    ]):
        sns.boxplot(data=df, x="output", y=col, palette=palette, ax=axes[idx], width=0.5)
        axes[idx].set_title(title, fontweight="bold")
        axes[idx].set_xticklabels(["Faible (0)", "Élevé (1)"])
        axes[idx].set_xlabel("Classe cible")
    plt.tight_layout()
    plt.savefig(os.path.join(CHARTS_DIR, "03_eda_boxplots.png"))
    plt.close()


def train_and_evaluate(df):
    feature_names = [c for c in df.columns if c != "output"]
    X = df[feature_names]
    y = df["output"]

    # Séparation stratifiée 80% apprentissage / 20% test
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

    candidates = {
        "Random Forest": {
            "pipeline": Pipeline([
                ("clf", RandomForestClassifier(n_estimators=100, max_depth=3, min_samples_leaf=1, random_state=42))
            ]),
            "params": "n_estimators=100, max_depth=3, criterion='gini', random_state=42",
            "justification": "Ensemble d'arbres de décision réduisant la variance et capturant les interactions non linéaires entre variables cliniques.",
        },
        "K-Nearest Neighbors (KNN)": {
            "pipeline": Pipeline([
                ("scaler", StandardScaler()),
                ("clf", KNeighborsClassifier(n_neighbors=11, metric="minkowski", p=2))
            ]),
            "params": "StandardScaler + n_neighbors=11, metric='euclidean'",
            "justification": "Modèle non paramétrique basé sur la proximité clinique des patients après normalisation StandardScaler.",
        },
        "Arbre de Décision": {
            "pipeline": Pipeline([
                ("clf", DecisionTreeClassifier(criterion="entropy", max_depth=5, random_state=42))
            ]),
            "params": "criterion='entropy', max_depth=5, random_state=42",
            "justification": "Modèle interprétable produisant des règles de décision cliniques explicites.",
        },
        "Régression Logistique": {
            "pipeline": Pipeline([
                ("scaler", StandardScaler()),
                ("clf", LogisticRegression(C=1.0, max_iter=1000, random_state=42))
            ]),
            "params": "StandardScaler + C=1.0, max_iter=1000",
            "justification": "Modèle linéaire probabiliste de référence pour l'estimation des odds-ratios.",
        },
    }

    results = []
    roc_curves_data = {}
    best_model_name = None
    best_score = -1.0
    best_pipeline = None
    best_probs = None
    best_preds = None
    best_cm = None

    for name, info in candidates.items():
        pipe = info["pipeline"]
        cv_scores = cross_val_score(pipe, X_train, y_train, cv=cv, scoring="accuracy")
        pipe.fit(X_train, y_train)
        preds = pipe.predict(X_test)
        probs = pipe.predict_proba(X_test)[:, 1]

        acc = float(accuracy_score(y_test, preds))
        prec = float(precision_score(y_test, preds))
        rec = float(recall_score(y_test, preds))
        f1 = float(f1_score(y_test, preds))
        auc = float(roc_auc_score(y_test, probs))
        cm = confusion_matrix(y_test, preds).tolist()
        fpr, tpr, _ = roc_curve(y_test, probs)

        roc_curves_data[name] = {
            "fpr": [round(float(x), 4) for x in fpr],
            "tpr": [round(float(x), 4) for x in tpr],
            "auc": round(auc, 4),
        }

        # Score composite privilégiant ROC-AUC, CV Accuracy et F1 en dépistage médical
        composite = 0.4 * auc + 0.35 * float(cv_scores.mean()) + 0.25 * f1

        model_record = {
            "name": name,
            "params": info["params"],
            "justification": info["justification"],
            "cv_accuracy_mean": round(float(cv_scores.mean()), 4),
            "cv_accuracy_std": round(float(cv_scores.std()), 4),
            "test_accuracy": round(acc, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1_score": round(f1, 4),
            "roc_auc": round(auc, 4),
            "confusion_matrix": cm,
        }
        results.append(model_record)

        if composite > best_score:
            best_score = composite
            best_model_name = name
            best_pipeline = pipe
            best_probs = probs
            best_preds = preds
            best_cm = cm

    # Importance des variables du modèle retenu (Random Forest)
    rf_clf = best_pipeline.named_steps["clf"]
    feature_importances = {}
    if hasattr(rf_clf, "feature_importances_"):
        importances = rf_clf.feature_importances_
        sorted_idx = np.argsort(importances)[::-1]
        for idx in sorted_idx:
            col = feature_names[idx]
            feature_importances[col] = round(float(importances[idx]), 4)

    # Graphique 4 : Matrices de confusion + Courbes ROC
    fig, axes = plt.subplots(1, 2, figsize=(12.5, 5))
    sns.heatmap(
        np.array(best_cm),
        annot=True,
        fmt="d",
        cmap="Blues",
        cbar=False,
        xticklabels=["Prédit : Faible (0)", "Prédit : Élevé (1)"],
        yticklabels=["Réel : Faible (0)", "Réel : Élevé (1)"],
        annot_kws={"size": 13, "weight": "bold"},
        ax=axes[0],
    )
    axes[0].set_title(f"Matrice de confusion — {best_model_name}", fontweight="bold")

    colors = ["#0284C7", "#0EA5E9", "#F59E0B", "#64748B"]
    for i, (name, roc) in enumerate(roc_curves_data.items()):
        lw = 2.6 if name == best_model_name else 1.6
        axes[1].plot(roc["fpr"], roc["tpr"], lw=lw, color=colors[i % len(colors)], label=f"{name} (AUC = {roc['auc']:.3f})")
    axes[1].plot([0, 1], [0, 1], "k--", lw=1, alpha=0.5, label="Aléatoire (AUC = 0.500)")
    axes[1].set_title("Courbes ROC comparatives sur le jeu de test", fontweight="bold")
    axes[1].set_xlabel("Taux de faux positifs (1 - Spécificité)")
    axes[1].set_ylabel("Taux de vrais positifs (Rappel / Sensibilité)")
    axes[1].legend(loc="lower right", fontsize=8.5)
    plt.tight_layout()
    plt.savefig(os.path.join(CHARTS_DIR, "04_confusion_roc.png"))
    plt.close()

    # Graphique 5 : Graphique résiduel (Résidus probabilistes : y_réel - p_prédit)
    residuals = y_test.values - best_probs
    fig, axes = plt.subplots(1, 2, figsize=(12.5, 4.8))

    colors_res = ["#E11D48" if abs(r) >= 0.5 else "#0284C7" for r in residuals]
    axes[0].scatter(best_probs, residuals, c=colors_res, alpha=0.82, edgecolors="white", linewidth=0.6, s=60)
    axes[0].axhline(0, color="#0F172A", linestyle="--", linewidth=1.2)
    axes[0].axhline(0.5, color="#94A3B8", linestyle=":", linewidth=1)
    axes[0].axhline(-0.5, color="#94A3B8", linestyle=":", linewidth=1)
    axes[0].set_title(f"Graphique résiduel ({best_model_name})", fontweight="bold")
    axes[0].set_xlabel("Probabilité prédite P(output = 1)")
    axes[0].set_ylabel("Résidu (y_réel - P_prédit)")

    # Importance des variables
    imp_cols = list(feature_importances.keys())[::-1]
    imp_vals = [feature_importances[c] for c in imp_cols]
    axes[1].barh(imp_cols, imp_vals, color="#0284C7", height=0.65)
    axes[1].set_title("Importance des variables cliniques (Random Forest)", fontweight="bold")
    axes[1].set_xlabel("Importance relative (Gini)")
    plt.tight_layout()
    plt.savefig(os.path.join(CHARTS_DIR, "05_residuals_feature_importance.png"))
    plt.close()

    # Sauvegarde du modèle entraîné avec Joblib
    model_path = os.path.join(MODEL_DIR, "heart_model.joblib")
    joblib.dump(
        {
            "pipeline": best_pipeline,
            "model_name": best_model_name,
            "feature_names": feature_names,
            "version": "1.0.0",
        },
        model_path,
    )

    residual_points = [
        {
            "index": int(i),
            "y_true": int(yt),
            "y_pred": int(yp),
            "prob": round(float(pr), 4),
            "residual": round(float(yt - pr), 4),
        }
        for i, (yt, yp, pr) in enumerate(zip(y_test.values, best_preds, best_probs))
    ]

    evaluation_summary = {
        "split": {
            "train_size": int(len(X_train)),
            "test_size": int(len(X_test)),
            "test_ratio": 0.20,
            "stratified": True,
            "random_state": 42,
        },
        "selected_model": best_model_name,
        "models_comparison": results,
        "feature_importances": feature_importances,
        "roc_curves": roc_curves_data,
        "residuals": residual_points,
        "classification_report_text": classification_report(
            y_test, best_preds, target_names=["Risque faible (0)", "Risque élevé (1)"]
        ),
    }
    return evaluation_summary


def main():
    print("[1/4] Chargement et nettoyage des données...")
    df, eda_summary = load_and_clean_data()
    print(f"      Jeu de données nettoyé : {eda_summary['clean_rows']} lignes ({eda_summary['duplicates_removed']} doublon supprimé), {eda_summary['missing_values_total']} valeur manquante.")

    print("[2/4] Génération des graphiques exploratoires Seaborn/Matplotlib...")
    generate_eda_charts(df)

    print("[3/4] Entraînement, validation croisée et évaluation des modèles...")
    evaluation_summary = train_and_evaluate(df)
    print(f"      Modèle retenu : {evaluation_summary['selected_model']}")
    for m in evaluation_summary["models_comparison"]:
        print(
            f"      - {m['name']}: Exactitude={m['test_accuracy']*100:.2f}% | Précision={m['precision']*100:.2f}% | Rappel={m['recall']*100:.2f}% | F1={m['f1_score']*100:.2f}% | AUC={m['roc_auc']:.3f}"
        )

    print("[4/4] Export des métriques JSON et du modèle Joblib...")
    summary_payload = {
        "eda": eda_summary,
        "evaluation": evaluation_summary,
        "features_schema": FEATURE_DESCRIPTIONS,
    }
    with open(os.path.join(MODEL_DIR, "metrics_summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary_payload, f, ensure_ascii=False, indent=2)

    print("Pipeline terminé avec succès.")


if __name__ == "__main__":
    main()
