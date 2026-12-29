const form = document.getElementById("predictForm");
const errorBox = document.getElementById("errorBox");
const resultBox = document.getElementById("resultBox");
const rawJson = document.getElementById("rawJson");
const resetBtn = document.getElementById("resetBtn");

const PRESETS = {
  high: {
    age: 54, sex: 1, cp: 2, trtbps: 135, chol: 240, fbs: 0,
    restecg: 1, thalachh: 168, exng: 0, oldpeak: 0.4, slp: 2, caa: 0, thall: 2,
  },
  low: {
    age: 63, sex: 1, cp: 0, trtbps: 150, chol: 274, fbs: 0,
    restecg: 0, thalachh: 112, exng: 1, oldpeak: 2.6, slp: 1, caa: 2, thall: 3,
  },
};

function applyValues(values) {
  Object.entries(values).forEach(([key, val]) => {
    const field = form.elements.namedItem(key);
    if (field) field.value = String(val);
  });
}

document.querySelectorAll("[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.getAttribute("data-preset");
    if (PRESETS[key]) applyValues(PRESETS[key]);
  });
});

resetBtn.addEventListener("click", () => {
  form.reset();
  errorBox.classList.add("hidden");
  rawJson.textContent = "{}";
  resultBox.innerHTML = `<p class="muted">Formulaire réinitialisé. Cliquez sur <strong>Lancer la prédiction</strong>.</p>`;
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorBox.classList.add("hidden");
  errorBox.textContent = "";

  const formData = new FormData(form);
  const payload = {};
  for (const [k, v] of formData.entries()) {
    payload[k] = k === "oldpeak" ? parseFloat(v) : parseInt(v, 10);
  }

  try {
    const response = await fetch("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    rawJson.textContent = JSON.stringify(data, null, 2);

    if (!response.ok) {
      errorBox.innerHTML = `<strong>Erreur (${response.status}) :</strong> ${data.error || "Requête invalide"}<br>${(data.details || []).join("<br>")}`;
      errorBox.classList.remove("hidden");
      return;
    }

    const isHigh = data.prediction === 1;
    resultBox.innerHTML = `
      <div class="result-card">
        <div class="${isHigh ? "risk-high" : "risk-low"}">${data.label}</div>
        <div class="prob-value">${data.probability_percent.toFixed(1)} %</div>
        <div>Niveau de risque estimé : <strong>${data.risk_level}</strong> · Modèle : <strong>${data.model_name}</strong></div>
      </div>
    `;
  } catch (err) {
    errorBox.textContent = "Impossible de joindre l'API Flask : " + err.message;
    errorBox.classList.remove("hidden");
  }
});
