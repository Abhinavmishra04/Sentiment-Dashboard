import "./styles.css";

const app = document.querySelector("#app");
app.innerHTML = `
  <main class="shell">
    <header class="topbar">
      <a class="brand" href="#top" aria-label="Sentiment home"><span class="brand-mark">S</span><span>signal<span class="brand-dot">.</span></span></a>
      <span class="topbar-note"><i></i> PRIVATE, IN-BROWSER ANALYSIS</span>
    </header>

    <section class="hero" id="top">
      <div class="hero-copy">
        <div class="eyebrow"><span class="eyebrow-line"></span> SENTIMENT ANALYSIS / NLP DASHBOARD</div>
        <h1>Understand<br /><span>what people think.</span></h1>
        <p>Turn unstructured feedback into clear sentiment signals. Analyze a message, explore sample reviews, or bring your own CSV.</p>
        <div class="hero-tags"><span>TRANSFORMER POWERED</span><span>LIVE ANALYSIS</span><span>BATCH INSIGHTS</span></div>
      </div>
      <div class="hero-orbit" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="orbit-core">S<span>.</span></div><i class="orbit-dot dot-a"></i><i class="orbit-dot dot-b"></i><i class="orbit-dot dot-c"></i><div class="orbit-label">SIGNAL<br />DETECTED</div></div>
    </section>

    <section class="workspace">
      <div class="section-heading"><div><span class="section-index">01</span><h2>Analyze a message</h2></div><span class="section-hint">A quick read on one piece of feedback</span></div>
      <div class="message-card">
        <label for="message">YOUR REVIEW</label>
        <textarea id="message" maxlength="12000" placeholder="For example: The quality is excellent and delivery was quick."></textarea>
        <div class="message-actions"><span id="message-count">0 / 12,000</span><button class="button button-primary" id="analyze-message">Analyze sentiment <span>↗</span></button></div>
      </div>
      <div id="single-result" class="single-result" aria-live="polite"></div>
    </section>

    <section class="workspace data-section">
      <div class="section-heading"><div><span class="section-index">02</span><h2>Choose your data</h2></div><span class="section-hint">Start with examples or upload a CSV</span></div>
      <div class="source-grid">
        <article class="source-card demo-card"><div class="source-icon">✳</div><div><h3>Try sample reviews</h3><p>Load a small set of positive and negative examples.</p></div><button id="load-demo" class="button button-secondary">Load demo reviews <span>→</span></button></article>
        <article class="source-card upload-card"><div class="source-icon">↑</div><div><h3>Upload your CSV</h3><p>Your file stays in this browser while it is analyzed.</p></div><label for="csv-file" class="button button-secondary file-button">Choose CSV <span>↑</span></label><input id="csv-file" type="file" accept=".csv,text/csv" hidden /></article>
      </div>
      <div id="data-status" class="data-status" aria-live="polite"></div>
    </section>

    <section id="configure" class="workspace configure-section" hidden>
      <div class="section-heading"><div><span class="section-index">03</span><h2>Configure your analysis</h2></div><span class="section-hint" id="row-summary"></span></div>
      <div class="configure-card">
        <div class="control-row"><label for="text-column">TEXT COLUMN</label><select id="text-column"></select><div class="row-control"><label for="row-limit">ROWS</label><input id="row-limit" type="range" min="1" max="1" value="1" /><output id="row-limit-value">1</output></div><button class="button button-primary" id="analyze-batch">Analyze dataset <span>↗</span></button></div>
      </div>
      <div id="batch-status" class="batch-status" aria-live="polite"></div>
    </section>

    <section id="insights" class="workspace insights-section" hidden>
      <div class="section-heading"><div><span class="section-index">04</span><h2>Sentiment insights</h2></div><div class="filter-control"><label for="sentiment-filter">SHOW</label><select id="sentiment-filter"><option>ALL</option><option>POSITIVE</option><option>NEGATIVE</option></select></div></div>
      <div id="metrics" class="metrics-grid"></div>
      <div class="chart-grid">
        <article class="chart-card"><div class="chart-title"><h3>Sentiment count</h3><span>01 / 05</span></div><div id="count-chart" class="chart-body"></div></article>
        <article class="chart-card"><div class="chart-title"><h3>Sentiment distribution</h3><span>02 / 05</span></div><div id="distribution-chart" class="chart-body"></div></article>
        <article class="chart-card"><div class="chart-title"><h3>Confidence score</h3><span>03 / 05</span></div><div id="confidence-chart" class="chart-body"></div></article>
        <article class="chart-card"><div class="chart-title"><h3>Score by sentiment</h3><span>04 / 05</span></div><div id="score-chart" class="chart-body"></div></article>
        <article class="chart-card chart-wide"><div class="chart-title"><h3>Sentiment trend</h3><span>05 / 05</span></div><div id="trend-chart" class="chart-body"></div></article>
      </div>
      <article class="table-card"><div class="chart-title"><h3>Review results</h3><span id="result-count"></span></div><div class="table-wrap"><table><thead><tr><th>REVIEW</th><th>SENTIMENT</th><th>CONFIDENCE</th></tr></thead><tbody id="result-rows"></tbody></table></div></article>
    </section>
    <footer><span>signal<span class="brand-dot">.</span> · SENTIMENT DASHBOARD</span><span>MODEL RUNS LOCALLY IN YOUR BROWSER</span></footer>
  </main>
  <div id="toast" class="toast" role="status" aria-live="polite"></div>
`;

const demoRows = [
  "This movie was absolutely fantastic!", "Amazing performance by the lead actor.",
  "I loved every moment of this film, brilliant storyline.", "Exceeded my expectations, highly recommended!",
  "A masterpiece! Cinematography and acting were top notch.", "Pretty good, but could have been better.",
  "A delightful experience, I laughed and cried.", "Great value for money, satisfied with the purchase.",
  "Outstanding performance, I will watch it again.", "The product works as expected, nothing extraordinary.",
  "I am really happy with this purchase.", "Best experience ever, highly satisfied!",
  "Excellent quality, very pleased.", "Totally loved it, amazing!", "Worst experience ever, totally disappointed.",
  "I would not recommend this to anyone.", "Absolutely horrible! I regret buying this.",
  "Not worth the hype, very disappointing.", "The story was boring and too predictable.", "Horrible taste and texture, won't buy again.",
].map((review) => ({ review }));

const worker = new Worker(new URL("./classifier.worker.js", import.meta.url), { type: "module" });
let nextRequest = 0;
const pending = new Map();
let rows = [];
let currentResults = [];
let toastTimer;

worker.onmessage = ({ data }) => {
  const request = pending.get(data.id);
  if (!request) return;
  if (data.progress) {
    const file = data.progress.file || "model files";
    const loaded = data.progress.loaded;
    const total = data.progress.total;
    const percent = total ? ` ${Math.round((loaded / total) * 100)}%` : "";
    setBatchStatus(`Preparing the sentiment model · ${file}${percent}`);
    return;
  }
  if (data.error) {
    pending.delete(data.id);
    request.reject(new Error(data.error));
    return;
  }
  if (data.output) {
    pending.delete(data.id);
    request.resolve(data.output);
  }
};

function classify(texts, statusTarget = "batch") {
  const id = ++nextRequest;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    if (statusTarget === "single") setSingleStatus("Loading model and analyzing…");
    else setBatchStatus("Loading model and analyzing…");
    worker.postMessage({ id, texts });
  });
}

function setSingleStatus(message, kind = "") {
  const target = document.querySelector("#single-result");
  target.className = `single-result status ${kind}`;
  target.textContent = message;
}
function setBatchStatus(message, kind = "") {
  const target = document.querySelector("#batch-status");
  target.className = `batch-status status ${kind}`;
  target.textContent = message;
}
function notify(message, kind = "") {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.className = `toast visible ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = "toast"; }, 3600);
}
function sentimentLabel(label) { return String(label).toUpperCase(); }

document.querySelector("#message").addEventListener("input", (event) => {
  document.querySelector("#message-count").textContent = `${event.target.value.length.toLocaleString()} / 12,000`;
});

document.querySelector("#analyze-message").addEventListener("click", async () => {
  const text = document.querySelector("#message").value.trim();
  if (!text) return setSingleStatus("Enter a review first.", "error");
  const button = document.querySelector("#analyze-message");
  button.disabled = true;
  try {
    const [result] = await classify([truncate(text)], "single");
    const label = sentimentLabel(result.label);
    const target = document.querySelector("#single-result");
    target.className = `single-result prediction ${label.toLowerCase()}`;
    target.innerHTML = `<div><span class="result-kicker">MODEL PREDICTION</span><strong>${label}</strong></div><div class="single-confidence"><span class="result-kicker">CONFIDENCE</span><strong>${(result.score * 100).toFixed(1)}%</strong></div>`;
  } catch (error) { setSingleStatus(`Unable to analyze this message: ${error.message}`, "error"); }
  finally { button.disabled = false; }
});

document.querySelector("#load-demo").addEventListener("click", () => loadRows(demoRows));
document.querySelector("#csv-file").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const parsed = parseCSV(await file.text());
    if (parsed.length < 2) throw new Error("The CSV needs a header and at least one row.");
    const headers = parsed[0].map((value, index) => value.trim() || `Column ${index + 1}`);
    const imported = parsed.slice(1).filter((record) => record.some((cell) => cell.trim())).map((record) => Object.fromEntries(headers.map((header, index) => [header, record[index] || ""])));
    if (!imported.length) throw new Error("No non-empty rows were found in that file.");
    loadRows(imported);
  } catch (error) { notify(error.message, "error"); }
  event.target.value = "";
});

function loadRows(data) {
  rows = data;
  currentResults = [];
  const columns = Object.keys(data[0] || {});
  const select = document.querySelector("#text-column");
  select.replaceChildren(...columns.map((column) => new Option(column, column)));
  const preferred = columns.find((column) => /review|comment|text|feedback|sentence/i.test(column));
  if (preferred) select.value = preferred;
  const limit = document.querySelector("#row-limit");
  limit.max = String(data.length);
  limit.value = String(Math.min(1000, data.length));
  updateRowControl();
  document.querySelector("#configure").hidden = false;
  document.querySelector("#insights").hidden = true;
  document.querySelector("#data-status").textContent = `${data.length.toLocaleString()} rows loaded · ${columns.length} columns available`;
  document.querySelector("#row-summary").textContent = `${data.length.toLocaleString()} rows ready`;
  document.querySelector("#configure").scrollIntoView({ behavior: "smooth", block: "start" });
}

document.querySelector("#text-column").addEventListener("change", () => {
  const column = document.querySelector("#text-column").value;
  const available = rows.filter((row) => String(row[column] ?? "").trim()).length;
  const slider = document.querySelector("#row-limit");
  slider.max = String(Math.max(1, available));
  slider.value = String(Math.min(Number(slider.value), Math.max(1, available)));
  updateRowControl();
});
document.querySelector("#row-limit").addEventListener("input", updateRowControl);
function updateRowControl() {
  const value = document.querySelector("#row-limit").value;
  document.querySelector("#row-limit-value").value = Number(value).toLocaleString();
}

document.querySelector("#analyze-batch").addEventListener("click", async () => {
  const column = document.querySelector("#text-column").value;
  const selected = rows.map((row) => String(row[column] ?? "").trim()).filter(Boolean).slice(0, Number(document.querySelector("#row-limit").value));
  if (!selected.length) return setBatchStatus("This column has no non-empty text to analyze.", "error");
  const button = document.querySelector("#analyze-batch");
  button.disabled = true;
  try {
    const output = await classify(selected);
    currentResults = selected.map((review, index) => ({ review, prediction: sentimentLabel(output[index].label), score: output[index].score }));
    renderInsights();
    document.querySelector("#insights").hidden = false;
    document.querySelector("#insights").scrollIntoView({ behavior: "smooth", block: "start" });
    setBatchStatus(`Analysis complete · ${currentResults.length.toLocaleString()} reviews`, "success");
  } catch (error) { setBatchStatus(`Unable to analyze this dataset: ${error.message}`, "error"); }
  finally { button.disabled = false; }
});

document.querySelector("#sentiment-filter").addEventListener("change", renderTable);

function truncate(text) { const words = text.split(/\s+/); return words.length > 400 ? words.slice(0, 400).join(" ") : text; }

function parseCSV(text) {
  const records = [];
  let record = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { record.push(cell); cell = ""; }
    else if (char === "\n") { record.push(cell.replace(/\r$/, "")); records.push(record); record = []; cell = ""; }
    else cell += char;
  }
  if (cell.length || record.length) { record.push(cell.replace(/\r$/, "")); records.push(record); }
  return records;
}

function renderInsights() {
  const positives = currentResults.filter((item) => item.prediction === "POSITIVE");
  const negatives = currentResults.filter((item) => item.prediction === "NEGATIVE");
  const average = currentResults.reduce((sum, item) => sum + item.score, 0) / currentResults.length;
  document.querySelector("#metrics").innerHTML = [
    ["REVIEWS ANALYZED", currentResults.length.toLocaleString(), "IN THIS RUN"],
    ["POSITIVE", `${currentResults.length ? (positives.length / currentResults.length * 100).toFixed(1) : 0}%`, `${positives.length} reviews`],
    ["NEGATIVE", `${currentResults.length ? (negatives.length / currentResults.length * 100).toFixed(1) : 0}%`, `${negatives.length} reviews`],
    ["AVG. CONFIDENCE", `${(average * 100).toFixed(1)}%`, "MODEL SCORE"],
  ].map(([label, value, note]) => `<article class="metric-card"><span>${label}</span><strong>${value}</strong><small>${note}</small></article>`).join("");
  renderCount(positives.length, negatives.length);
  renderDistribution(positives.length, negatives.length);
  renderConfidence();
  renderScore(positives, negatives);
  renderTrend();
  renderTable();
}

function renderCount(positive, negative) {
  const max = Math.max(positive, negative, 1);
  document.querySelector("#count-chart").innerHTML = `<div class="bar-chart">${[["POSITIVE", positive, "positive"], ["NEGATIVE", negative, "negative"]].map(([label, count, kind]) => `<div class="bar-row"><span>${label}</span><div class="bar-track"><i class="${kind}" style="width:${count / max * 100}%"></i></div><strong>${count}</strong></div>`).join("")}</div>`;
}
function renderDistribution(positive, negative) {
  const total = Math.max(positive + negative, 1), split = positive / total * 100;
  document.querySelector("#distribution-chart").innerHTML = `<div class="donut-wrap"><div class="donut" style="background:conic-gradient(var(--lime) 0 ${split}%, var(--cobalt) ${split}% 100%)"><div><strong>${(positive + negative).toLocaleString()}</strong><span>TOTAL</span></div></div><div class="legend"><span><i class="legend-positive"></i>Positive <strong>${positive}</strong></span><span><i class="legend-negative"></i>Negative <strong>${negative}</strong></span></div></div>`;
}
function renderConfidence() {
  const buckets = Array.from({ length: 10 }, (_, i) => currentResults.filter(({ score }) => Math.min(9, Math.floor(score * 10)) === i).length);
  const max = Math.max(...buckets, 1);
  document.querySelector("#confidence-chart").innerHTML = `<div class="histogram">${buckets.map((count, i) => `<div class="histogram-col"><i style="height:${count / max * 100}%"></i><span>${i + 1}</span></div>`).join("")}</div><div class="axis-note">CONFIDENCE SCORE · 0–100%</div>`;
}
function renderScore(positives, negatives) {
  const avg = (items) => items.length ? items.reduce((sum, item) => sum + item.score, 0) / items.length : 0;
  const p = avg(positives), n = avg(negatives);
  document.querySelector("#score-chart").innerHTML = `<div class="score-rows">${[["POSITIVE", p, "positive"], ["NEGATIVE", n, "negative"]].map(([label, score, kind]) => `<div class="score-row"><span>${label}</span><div class="score-track"><i class="${kind}" style="width:${score * 100}%"></i></div><strong>${(score * 100).toFixed(1)}%</strong></div>`).join("")}</div><div class="axis-note">MEAN CONFIDENCE BY PREDICTION</div>`;
}
function renderTrend() {
  const values = currentResults.slice(0, 80).map((item) => item.prediction === "POSITIVE" ? 1 : 0);
  const width = 720, height = 120, pad = 8;
  const points = values.map((value, index) => `${pad + (values.length < 2 ? 0 : index / (values.length - 1) * (width - 2 * pad))},${height - pad - value * (height - 2 * pad)}`).join(" ");
  document.querySelector("#trend-chart").innerHTML = `<svg class="trend-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Sentiment prediction sequence"><line x1="0" y1="${height / 2}" x2="${width}" y2="${height / 2}" class="trend-grid"/><polyline points="${points}" fill="none" stroke="var(--lime)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${values.map((value, index) => `<circle cx="${pad + (values.length < 2 ? 0 : index / (values.length - 1) * (width - 2 * pad))}" cy="${height - pad - value * (height - 2 * pad)}" r="3" fill="${value ? "var(--lime)" : "var(--cobalt)"}"/>`).join("")}</svg><div class="trend-legend"><span><i class="legend-positive"></i>POSITIVE</span><span><i class="legend-negative"></i>NEGATIVE</span><span class="trend-cap">FIRST ${values.length} REVIEWS · POSITIVE = 1</span></div>`;
}
function renderTable() {
  const filter = document.querySelector("#sentiment-filter").value;
  const filtered = currentResults.filter((item) => filter === "ALL" || item.prediction === filter);
  document.querySelector("#result-count").textContent = `${filtered.length.toLocaleString()} ROWS`;
  const body = document.querySelector("#result-rows");
  body.replaceChildren();
  for (const item of filtered.slice(0, 250)) {
    const tr = document.createElement("tr");
    const review = document.createElement("td"); review.textContent = item.review; review.className = "review-cell";
    const prediction = document.createElement("td"); prediction.innerHTML = `<span class="pill ${item.prediction.toLowerCase()}">${item.prediction}</span>`;
    const score = document.createElement("td"); score.textContent = `${(item.score * 100).toFixed(1)}%`; score.className = "score-cell";
    tr.append(review, prediction, score); body.append(tr);
  }
  if (filtered.length > 250) {
    const tr = document.createElement("tr"), td = document.createElement("td");
    td.colSpan = 3; td.textContent = `Showing first 250 of ${filtered.length.toLocaleString()} matching reviews.`; td.className = "table-note"; tr.append(td); body.append(tr);
  }
}
