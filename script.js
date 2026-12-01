const API_URL = "https://mental-health-signal-qpkj.onrender.com/predict";

// Score range from the page text (0-10). Change if your model differs.
const SCORE_MIN = 0;
const SCORE_MAX = 10;
const ARC_LENGTH = 314.16; // length of the half-circle gauge path

// Keys must match the Pydantic field names in main.py
const FIELDS = {
  age:                     { label: "Age", type: "number", min: 10, max: 100, integer: true },
  gender:                  { label: "Gender", type: "text" },
  country:                 { label: "Country", type: "text" },
  academic_level:          { label: "Academic level", type: "text" },
  most_used_platform:      { label: "Platform", type: "text" },
  purpose_of_use:          { label: "Purpose", type: "text" },
  avg_daily_usage_hours:   { label: "Screen time", type: "number", min: 0, max: 24 },
  daily_unlocks:           { label: "Daily unlocks", type: "number", min: 0, integer: true },
  study_hours:             { label: "Study hours", type: "number", min: 0, max: 24 },
  physical_activity_hours: { label: "Physical activity", type: "number", min: 0, max: 24 },
  sleep_hours_per_night:   { label: "Sleep", type: "number", min: 0, max: 24 },
  stress_level:            { label: "Stress level", type: "text" },
};

const form       = document.getElementById("predict-form");
const submitBtn  = document.getElementById("submit-btn");
const stressBtns = document.querySelectorAll(".seg-btn");
const stressInput = document.getElementById("stress_level");

const states = {
  idle:    document.getElementById("state-idle"),
  loading: document.getElementById("state-loading"),
  result:  document.getElementById("state-result"),
  error:   document.getElementById("state-error"),
};
const scoreNumber = document.getElementById("score-number");
const scoreBand   = document.getElementById("score-band");
const scoreContext = document.getElementById("score-context");
const errorCopy   = document.getElementById("error-copy");
const gaugeFill   = document.getElementById("gauge-fill");
const resultGauge = document.getElementById("result-gauge");
const scoreTime   = document.getElementById("score-time");

function showState(name) {
  for (const [key, el] of Object.entries(states)) el.hidden = key !== name;
}

/* ---------- Gauge setup ---------- */
const SVG_NS = "http://www.w3.org/2000/svg";

function drawTicks() {
  document.querySelectorAll(".gauge-ticks").forEach((group) => {
    for (let i = 0; i <= 10; i++) {
      const angle = Math.PI - (i * Math.PI) / 10;
      const [r1, r2] = i % 5 === 0 ? [108, 120] : [110, 117];
      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", 120 + r1 * Math.cos(angle));
      line.setAttribute("y1", 140 - r1 * Math.sin(angle));
      line.setAttribute("x2", 120 + r2 * Math.cos(angle));
      line.setAttribute("y2", 140 - r2 * Math.sin(angle));
      group.appendChild(line);
    }
  });
}

// The gradient is referenced from JS because url(#id) inside an external
// stylesheet is unreliable in some browsers.
gaugeFill.setAttribute("stroke", "url(#gaugeGradient)");

const needle = document.createElementNS(SVG_NS, "line");
needle.setAttribute("class", "gauge-needle");
needle.setAttribute("x1", 120);
needle.setAttribute("y1", 140);
needle.setAttribute("x2", 120);
needle.setAttribute("y2", 62);
resultGauge.insertBefore(needle, resultGauge.querySelector(".gauge-needle-hub"));

/* ---------- Validation ---------- */
function setFieldError(name, message) {
  const input = form.elements[name];
  input.closest(".field").classList.toggle("invalid", Boolean(message));
  form.querySelector(`.error-msg[data-for="${name}"]`).textContent = message || "";
}

// Returns an error message, or "" when the field is valid
function validateField(name) {
  const rule = FIELDS[name];
  const raw = form.elements[name].value.trim();

  if (raw === "") return `${rule.label} is required.`;

  if (rule.type === "number") {
    const value = Number(raw);
    if (Number.isNaN(value)) return `${rule.label} must be a number.`;
    if (rule.integer && !Number.isInteger(value)) return `${rule.label} must be a whole number.`;
    if (rule.min !== undefined && value < rule.min) return `${rule.label} must be at least ${rule.min}.`;
    if (rule.max !== undefined && value > rule.max) return `${rule.label} must be at most ${rule.max}.`;
  }
  return "";
}

function validateForm() {
  let firstInvalid = null;
  for (const name of Object.keys(FIELDS)) {
    const message = validateField(name);
    setFieldError(name, message);
    if (message && !firstInvalid) firstInvalid = name;
  }
  if (firstInvalid) {
    const target = firstInvalid === "stress_level" ? stressBtns[0] : form.elements[firstInvalid];
    target.focus();
  }
  return firstInvalid === null;
}

function buildPayload() {
  const payload = {};
  for (const [name, rule] of Object.entries(FIELDS)) {
    const raw = form.elements[name].value.trim();
    payload[name] = rule.type === "number" ? Number(raw) : raw;
  }
  return payload;
}

/* ---------- API ---------- */
async function describeHttpError(response) {
  if (response.status === 422) {
    try {
      const data = await response.json();
      if (Array.isArray(data.detail)) {
        const lines = data.detail.map((d) => `${d.loc[d.loc.length - 1]}: ${d.msg}`);
        return `The server rejected some inputs (422). ${lines.join("; ")}`;
      }
    } catch (_) {}
    return "The server rejected the inputs (422). Please check every field.";
  }
  if (response.status >= 500) {
    return `The server hit an internal error (${response.status}). Check the terminal running FastAPI for details.`;
  }
  return `Unexpected response from the server (${response.status}).`;
}

async function requestPrediction(payload) {
  let response;
  try {
    response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    throw new Error(
      "Could not reach the backend. Make sure FastAPI is running " +
      "(uvicorn main:app --reload) at 127.0.0.1:8000 and that CORS is enabled."
    );
  }

  if (!response.ok) throw new Error(await describeHttpError(response));

  const data = await response.json();
  if (typeof data.predicted_mental_health_score !== "number") {
    throw new Error("The server replied, but without a predicted_mental_health_score.");
  }
  return data.predicted_mental_health_score;
}

/* ---------- Result ---------- */
// Counts up to the score; the final text is always the exact value received
function countUp(target) {
  const decimals = (String(target).split(".")[1] || "").length;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    scoreNumber.textContent = target;
    return;
  }
  const start = performance.now();
  const duration = 1200;
  (function frame(now) {
    const t = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    scoreNumber.textContent = t < 1 ? (target * eased).toFixed(decimals) : String(target);
    if (t < 1) requestAnimationFrame(frame);
  })(start);
}

function showResult(score, payload) {
  countUp(score);
  scoreTime.textContent =
    "Predicted at " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  scoreBand.textContent = "Model prediction";
  scoreContext.textContent =
    "Generated by the model from the answers you entered. It is an estimate, not a diagnosis.";

  showState("result");

  const fraction = Math.min(Math.max((score - SCORE_MIN) / (SCORE_MAX - SCORE_MIN), 0), 1);
  gaugeFill.style.strokeDashoffset = ARC_LENGTH;
  needle.style.transform = "rotate(-90deg)";
  requestAnimationFrame(() => requestAnimationFrame(() => {
    gaugeFill.style.strokeDashoffset = ARC_LENGTH * (1 - fraction);
    needle.style.transform = `rotate(${-90 + fraction * 180}deg)`;
  }));
}

function resetAll() {
  form.reset();
  Object.keys(FIELDS).forEach((name) => setFieldError(name, ""));
  showState("idle");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- Events ---------- */
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!validateForm()) return;

  submitBtn.disabled = true;
  submitBtn.classList.add("loading");
  submitBtn.querySelector(".btn-label").textContent = "Reading…";
  showState("loading");
  document.getElementById("result-inner").scrollIntoView({ behavior: "smooth", block: "nearest" });

  try {
    const payload = buildPayload();
    showResult(await requestPrediction(payload), payload);
  } catch (err) {
    errorCopy.textContent = err.message;
    showState("error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.classList.remove("loading");
    submitBtn.querySelector(".btn-label").textContent = "Read my signal";
  }
});

// Clear a field's error as soon as it becomes valid
form.addEventListener("input", (event) => {
  const name = event.target.name;
  if (FIELDS[name] && event.target.closest(".field").classList.contains("invalid")) {
    setFieldError(name, validateField(name));
  }
});
form.addEventListener("change", (event) => {
  const name = event.target.name;
  if (FIELDS[name] && event.target.closest(".field").classList.contains("invalid")) {
    setFieldError(name, validateField(name));
  }
});

// Stress level buttons write into the hidden input
stressBtns.forEach((btn) => {
  btn.setAttribute("aria-pressed", "false");
  btn.addEventListener("click", () => {
    stressBtns.forEach((b) => {
      const active = b === btn;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    stressInput.value = btn.dataset.value;
    setFieldError("stress_level", "");
  });
});

// form.reset() does not clear a hidden input, so do it here
form.addEventListener("reset", () => {
  stressInput.value = "";
  stressBtns.forEach((b) => {
    b.classList.remove("active");
    b.setAttribute("aria-pressed", "false");
  });
});

document.getElementById("reset-btn").addEventListener("click", resetAll);
document.getElementById("error-retry-btn").addEventListener("click", () => {
  showState("idle");
  submitBtn.focus();
});

drawTicks();
showState("idle");
