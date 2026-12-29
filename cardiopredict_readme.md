# CardioPredict

CardioPredict est une application web full-stack de machine learning dédiée à la prédiction du risque cardiovasculaire. Elle combine un frontend **React + Vite + TypeScript**, un serveur **Node.js / Express (`tsx`)** et une API **Python Flask** exposant un pipeline de classification entraîné avec `scikit-learn`.

## Architecture du projet

* **Frontend :** React, TypeScript, Vite (accessible sur `http://localhost:3000`)

* **Serveur backend / proxy :** Node.js (`server.ts` via `tsx`) sur le port `3000`

* **API d'inférence ML :** Python Flask (`ml_project/app.py`) sur le port `5001`

* **Modèle et traitement des données :** `scikit-learn`, `joblib`, `pandas`, `numpy`

## Prérequis

Avant d'installer les dépendances, assurez-vous que les outils suivants sont installés sur la machine :

* **Node.js :** `v20.16.0` ou supérieur (inclut `npm`)

* **Python :** `3.10` ou supérieur (inclut `pip`)

## Dépendances installées

### 1. Dépendances Node.js (`package.json`)

Installées via `npm install` :

* `vite` et `@vitejs/plugin-react` — Outil de build frontend et intégration React

* `tsx` — Environnement d'exécution TypeScript pour `server.ts`

* Toutes les bibliothèques d'interface, de routage et de serveur déclarées dans `package.json`

### 2. Dépendances Python (`ml_project/requirements.txt`)

Installées via `pip install -r ml_project/requirements.txt` :

| Paquet | Version | Rôle |
| ----- | ----- | ----- |
| `Flask` | `3.1.3` | Framework API REST servant les routes de prédiction |
| `flask-cors` | `6.0.5` | Gestion du partage de ressources multi-origines (CORS) entre le frontend et l'API |
| `scikit-learn` | `1.9.1` | Pipeline de machine learning (`Pipeline`, `RandomForestClassifier`, `DecisionTreeClassifier`) |
| `joblib` | `1.6.0` | Chargement du modèle sérialisé (`.joblib`) |
| `pandas` | `3.1.2` | Mise en forme tabulaire des variables d'entrée du modèle |
| `numpy` | `2.5.5` | Calcul numérique et opérations sur les tableaux |
| `scipy` | `1.18.1` | Socle de calcul scientifique utilisé par `scikit-learn` |
| `Werkzeug` | `3.1.9` | Utilitaire WSGI pour Flask |
| `Jinja2` | `3.1.6` | Moteur de templates utilisé par Flask |
| `click` | `8.5.1` | Gestion de l'interface en ligne de commande pour Flask |
| `itsdangerous` | `2.2.0` | Signature cryptographique des données pour Flask |
| `blinker` | `1.9.0` | Gestion des signaux internes pour Flask |
| `MarkupSafe` | `3.0.4` | Échappement sécurisé des chaînes pour Jinja2 |
| `cloudpickle` | `3.1.3` | Sérialisation avancée utilisée par `joblib` |
| `narwhals` | `2.30.0` | Couche de compatibilité de dataframes pour `scikit-learn` |
| `python-dateutil` | `4.0.0` | Utilitaires de gestion des dates pour `pandas` |
| `threadpoolctl` | `3.8.0` | Contrôle des pools de threads pour `scikit-learn` et `scipy` |
| `tzdata` | `2026.6` | Base de données des fuseaux horaires pour `pandas` |

## Installation étape par étape

Ouvrez un terminal à la racine du dossier `cardiopredict` et exécutez les commandes suivantes :

### Étape 1 : Installer les paquets Node.js

```bash
npm install
```

### Étape 2 : Installer les paquets Python

```bash
pip install -r ml_project/requirements.txt
```

*(Vous pouvez également installer directement les bibliothèques principales : `pip install flask flask-cors joblib pandas scikit-learn`)*

### Étape 3 : Variables d'environnement (`.env`)

Si les fonctionnalités liées à l'IA sont utilisées, vérifiez que le fichier `.env` est présent à la racine du projet avec la clé API correspondante configurée.

## Lancement de l'application

1. Démarrez simultanément le serveur Node.js et le backend Flask depuis la racine du projet :

   ```bash
   npm run dev
   ```

2. Patientez jusqu'à ce que le terminal confirme que les deux services sont prêts :

   * `[Flask] * Running on http://127.0.0.1:5001`

   * `[Server] Flask prêt: true`

   * `Serveur CardioPredict prêt sur http://0.0.0.0:3000`

3. Ouvrez votre navigateur et rendez-vous sur :

   ```text
   http://localhost:3000
   ```

## Remarques

* **Avertissement de version scikit-learn :** Le modèle enregistré a été entraîné avec `scikit-learn 1.6.1` et se charge correctement avec la version `1.9.1` (un `InconsistentVersionWarning` dans la console est normal et sans impact bloquant).

* **Préparation de l'archive :** Les dossiers `node_modules/` et `__pycache__/` sont exclus du dossier de soumission afin de garder l'archive légère et compatible entre systèmes ; la commande `npm install` réinstalle automatiquement toutes les dépendances Node.