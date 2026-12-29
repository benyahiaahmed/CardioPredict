# Mini-Projet Machine Learning : Prédiction de Crise Cardiaque

**Établissement :** Institut Supérieur d'Informatique du Kef (ISI Kef) — Département d'Informatique  
**Filière :** L3 — Année Universitaire 2025-2026  
**Matière :** Machine Learning — Enseignante : Raouia BOUABDALLAH

---

## 1. Introduction et objectif du projet

Les maladies cardiovasculaires constituent l'une des principales causes de mortalité dans le monde. Un dépistage précoce des patients présentant un risque élevé d'accident cardiaque permet aux praticiens d'intervenir plus rapidement grâce à des examens complémentaires et des mesures préventives adaptées.

L'objectif de ce mini-projet est de concevoir, évaluer et déployer une chaîne complète de Machine Learning pour la **prédiction binaire du risque de crise cardiaque** à partir de paramètres cliniques mesurés lors d'un bilan cardiologique :

1. Réaliser une analyse exploratoire (EDA) rigoureuse du jeu de données avec Pandas, NumPy, Seaborn et Matplotlib.
2. Préparer les données, entraîner et comparer plusieurs algorithmes de classification supervisée avec Scikit-learn (`Random Forest`, `K-Nearest Neighbors`, `Arbre de Décision`, `Régression Logistique`).
3. Évaluer la qualité des modèles à l'aide des métriques de classification (Exactitude, Précision, Rappel, F1-score, ROC-AUC, matrice de confusion) et d'une analyse des résidus.
4. Sauvegarder le modèle retenu via Joblib et le déployer sous forme d'API REST Python avec Flask.
5. Développer une application web intuitive en français connectée à l'API via `fetch()`.

---

## 2. Description du jeu de données

### 2.1 Source, volumétrie et nettoyage

Le jeu de données principal (`heart.csv`) contient initialement **303 dossiers patients** et **14 colonnes** : 13 variables explicatives cliniques et 1 variable cible binaire (`output`).

- **Valeurs manquantes :** 0 valeur manquante détectée sur l'ensemble des 14 colonnes.
- **Doublons :** 1 doublon exact détecté et supprimé lors du prétraitement, ramenant l'échantillon propre à **302 observations uniques**.
- **Répartition de la cible (`output`) :** 164 patients en classe `1` (risque élevé, soit 54,3 %) et 138 patients en classe `0` (risque faible, soit 45,7 %). Le jeu de données est donc bien équilibré.
- **Note sur le fichier secondaire (`o2Saturation.csv`) :** Ce fichier compagnon regroupe 3 586 mesures univariées de saturation en oxygène (`min = 96,5 %`, `moyenne = 98,24 %`, `max = 99,6 %`) sans identifiant patient ni horodatage permettant une jointure fiable avec les 303 dossiers de `heart.csv`. Il a donc été documenté mais exclu de l'apprentissage supervisé afin d'éviter toute fuite ou appariement artificiel.

### 2.2 Dictionnaire des variables cliniques

| Variable | Signification clinique | Type | Plage observée | Moyenne (Médiane) | Corrélation avec `output` |
|---|---|---|---|---|---|
| `age` | Âge du patient (ans) | Continue (`int64`) | 29 – 77 | 54,42 (55,5) | -0,2215 |
| `sex` | Sexe biologique (1 = Homme, 0 = Femme) | Binaire | 0 – 1 | 0,68 (1,0) | -0,2836 |
| `cp` | Type de douleur thoracique (0 à 3) | Catégorielle ordinale | 0 – 3 | 0,96 (1,0) | **+0,4321** |
| `trtbps` | Pression artérielle au repos (mm Hg) | Continue (`int64`) | 94 – 200 | 131,60 (130,0) | -0,1463 |
| `chol` | Cholestérol sérique (mg/dl) | Continue (`int64`) | 126 – 564 | 246,50 (240,5) | -0,0814 |
| `fbs` | Glycémie à jeun > 120 mg/dl (1 = Oui) | Binaire | 0 – 1 | 0,15 (0,0) | -0,0268 |
| `restecg` | Résultat ECG au repos (0 à 2) | Catégorielle | 0 – 2 | 0,53 (1,0) | +0,1349 |
| `thalachh` | Fréquence cardiaque max atteinte (bpm) | Continue (`int64`) | 71 – 202 | 149,57 (152,5) | **+0,4200** |
| `exng` | Angine induite par l'exercice (1 = Oui) | Binaire | 0 – 1 | 0,33 (0,0) | **-0,4356** |
| `oldpeak` | Dépression du segment ST (mm) | Continue (`float64`) | 0,0 – 6,2 | 1,04 (0,8) | **-0,4291** |
| `slp` | Pente du segment ST à l'effort (0 à 2) | Catégorielle ordinale | 0 – 2 | 1,40 (1,0) | +0,3439 |
| `caa` | Nombre de vaisseaux majeurs colorés (0 à 4) | Discrète (`int64`) | 0 – 4 | 0,72 (0,0) | **-0,4090** |
| `thall` | Thalassémie (0 à 3) | Catégorielle | 0 – 3 | 2,31 (2,0) | -0,3431 |

### 2.3 Interprétation des corrélations et choix des variables

L'analyse de la matrice de corrélation met en évidence les facteurs les plus discriminants vis-à-vis de `output` :
- **Corrélations positives fortes :** `cp` (+0,4321), `thalachh` (+0,4200) et `slp` (+0,3439).
- **Corrélations négatives fortes :** `exng` (-0,4356), `oldpeak` (-0,4291), `caa` (-0,4090) et `thall` (-0,3431).

L'ensemble des 13 variables cliniques est conservé dans le pipeline car même les variables à corrélation linéaire modérée (comme `age`, `trtbps`, `chol`) contribuent aux interactions non linéaires capturées par les arbres de décision et les méthodes par voisinage.

---

## 3. Modélisation et justification du modèle choisi

### 3.1 Séparation des données et validation croisée

Les 302 observations uniques ont été divisées de manière stratifiée (`stratify=y`, `random_state=42`) en :
- **Jeu d'apprentissage (80 %) :** 241 patients.
- **Jeu de test (20 %) :** 61 patients (28 classe `0`, 33 classe `1`).

Une validation croisée stratifiée à 5 plis (`StratifiedKFold(n_splits=5)`) a été appliquée sur le jeu d'apprentissage afin d'évaluer la stabilité de chaque modèle avant l'évaluation finale sur le jeu de test.

### 3.2 Justification du modèle retenu : Random Forest

Quatre familles de modèles ont été entraînées et comparées : `Random Forest`, `K-Nearest Neighbors (KNN)` (avec normalisation `StandardScaler` et `k=11`), `Arbre de Décision` (`criterion='entropy', max_depth=5`) et `Régression Logistique`.

Le modèle **Random Forest** (`n_estimators=100, max_depth=3, criterion='gini', random_state=42`) a été retenu pour le déploiement pour trois raisons majeures :
1. **Meilleure généralisation en validation croisée :** 84,24 % d'exactitude moyenne sur 5 plis (contre 80,11 % pour KNN et 77,17 % pour l'arbre de décision seul).
2. **Meilleure capacité de discrimination probabiliste :** score **ROC-AUC de 0,9134** sur le jeu de test, garantissant des probabilités de risque bien calibrées pour l'interface clinique.
3. **Robustesse et réduction du sur-apprentissage :** en limitant la profondeur des 100 arbres à `max_depth=3`, l'ensemble agrège des règles simples sans mémoriser le bruit d'un échantillon de 302 patients.

Les variables ayant la plus forte importance Gini dans le modèle retenu sont : `cp` (21,39 %), `thall` (15,09 %), `caa` (13,01 %), `oldpeak` (12,68 %), `thalachh` (10,14 %) et `exng` (9,64 %).

---

## 4. Évaluation du modèle et interprétation

### 4.1 Tableau comparatif des métriques sur le jeu de test (61 patients)

| Modèle | Exactitude CV (5-fold) | Exactitude Test | Précision | Rappel (Sensibilité) | F1-Score | ROC-AUC |
|---|---|---|---|---|---|---|
| **Random Forest (Retenu)** | **84,24 %** | **81,97 %** | **77,50 %** | **93,94 %** | **84,93 %** | **0,9134** |
| K-Nearest Neighbors (`k=11`) | 80,11 % | 81,97 % | 77,50 % | 93,94 % | 84,93 % | 0,8869 |
| Arbre de Décision (`entropy`, `depth=5`) | 77,17 % | 83,61 % | 78,05 % | 96,97 % | 86,49 % | 0,8241 |
| Régression Logistique (`C=1.0`) | 81,34 % | 78,69 % | 76,32 % | 87,88 % | 81,69 % | 0,8647 |

### 4.2 Matrice de confusion et interprétation clinique

Pour le modèle retenu (**Random Forest**) sur les 61 patients du jeu de test :
- **Vrais Négatifs (VN) = 19** | **Faux Positifs (FP) = 9**
- **Faux Négatifs (FN) = 2** | **Vrais Positifs (VP) = 31**

Dans un contexte de dépistage médical, le **Rappel de 93,94 %** (31 cas positifs correctement détectés sur 33, soit seulement 2 faux négatifs) est particulièrement satisfaisant : il minimise le risque de ne pas détecter un patient en danger cardiaque.

### 4.3 Analyse du graphique résiduel

En classification probabiliste, le résidu est défini par $r_i = y_i - \hat{p}_i$ où $y_i \in \{0, 1\}$ est la classe réelle et $\hat{p}_i \in [0, 1]$ la probabilité prédite pour la classe `1`.
- La majorité des observations se situe dans la bande $[-0{,}5 ; +0{,}5]$, confirmant une classification correcte et confiante.
- Les 11 erreurs de classification ($|r_i| \ge 0{,}5$) correspondent principalement à des faux positifs modérés ($\hat{p}_i \in [0{,}50 ; 0{,}70]$) où le modèle privilégie la prudence clinique.

---

## 5. Déploiement du modèle (API Flask + Application Web)

### 5.1 Sauvegarde et API REST Flask (`app.py`)

Le pipeline entraîné est sérialisé avec `joblib.dump()` dans `model/heart_model.joblib`. L'API Flask expose trois routes principales :
- `GET /health` : vérifie la disponibilité de l'API et le chargement du modèle.
- `GET /model-info` : retourne les statistiques EDA et les métriques d'évaluation.
- `POST /predict` : accepte un objet JSON contenant les 13 variables cliniques, valide strictement leurs types et plages physiologiques (renvoyant un code HTTP `400` explicite en cas d'anomalie), puis retourne la classe prédite (`0` ou `1`), la probabilité exprimée en pourcentage et le niveau de risque (`Faible`, `Modéré`, `Élevé`).

### 5.2 Application Web connectée à l'API

L'interface web (`CardioPredict`) permet à l'utilisateur de saisir les 13 paramètres cliniques via des champs contrôlés, de charger des profils types (faible / modéré / élevé), d'envoyer une requête asynchrone `fetch('/predict', { method: 'POST', ... })` à l'API Flask et de visualiser immédiatement le score de risque, les facteurs cliniques contributifs et les erreurs de validation éventuelles.

---

## 6. Conclusion et pistes d'amélioration

Ce projet a permis de couvrir l'intégralité du cycle de vie d'un modèle de Machine Learning : nettoyage et exploration statistique, modélisation comparative sous Scikit-learn, évaluation critique orientée sensibilité clinique, déploiement REST sous Flask et intégration dans une application web ergonomique.

**Pistes d'amélioration futures :**
- **Enrichissement des données :** entraîner le modèle sur un jeu multi-centrique plus large (plusieurs milliers de dossiers) pour réduire la variance des estimations.
- **Calibration et seuils cliniques :** ajuster dynamiquement le seuil de décision (actuellement 0,50) selon la tolérance clinique souhaitée entre faux positifs et faux négatifs, et intégrer des courbes de calibration de Platt ou isotoniques.
- **Explicabilité locale (SHAP) :** calculer la contribution exacte de chaque variable pour un patient donné afin d'accompagner la décision médicale.
- **Conteneurisation :** packager l'API Flask (avec Gunicorn) et le frontal web dans un conteneur Docker pour un déploiement hospitalier reproductible.
