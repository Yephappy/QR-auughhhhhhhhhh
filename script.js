/* global QRCode */

const $ = (id) => document.getElementById(id);

const els = {
  text: $("text"),
  size: $("size"),
  margin: $("margin"),
  ecc: $("ecc"),
  format: $("format"),
  dark: $("dark"),
  light: $("light"),
  auto: $("auto"),
  generate: $("generate"),
  download: $("download"),
  clear: $("clear"),
  output: $("output"),
  status: $("status"),
};

let lastDataUrl = null;
let lastSvg = null;

function setStatus(msg) {
  els.status.textContent = msg || "";
}

function normalizeInput(value) {
  return (value ?? "").trim();
}

function clampInt(n, min, max, fallback) {
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

// ✅ Opciones correctas para `qrcode` (node-qrcode en CDN)
function getOptions() {
  const size = clampInt(parseInt(els.size.value, 10), 128, 2048, 320);
  const margin = clampInt(parseInt(els.margin.value, 10), 0, 10, 2);

  return {
    width: size,
    margin,
    errorCorrectionLevel: els.ecc.value, // 'L' | 'M' | 'Q' | 'H'
    color: {
      dark: els.dark.value,
      light: els.light.value,
    },
  };
}

async function generateQR() {
  try {
    const text = normalizeInput(els.text.value);

    if (!text) {
      els.output.innerHTML = "";
      lastDataUrl = null;
      lastSvg = null;
      setStatus("Escribe algo para generar el QR.");
      return;
    }

    const format = els.format.value; // "png" | "svg"
    const opts = getOptions();

    setStatus("Generando...");

    if (format === "svg") {
      lastSvg = await QRCode.toString(text, { ...opts, type: "svg" });
      lastDataUrl = null;
      els.output.innerHTML = lastSvg;
      setStatus("Listo (SVG).");
    } else {
      lastDataUrl = await QRCode.toDataURL(text, { ...opts, type: "image/png" });
      lastSvg = null;

      const img = new Image();
      img.alt = "QR generado";
      img.src = lastDataUrl;
      img.style.maxWidth = "100%";
      img.style.height = "auto";

      els.output.innerHTML = "";
      els.output.appendChild(img);
      setStatus("Listo (PNG).");
    }
  } catch (err) {
    console.error(err);
    setStatus("Error generando el QR. Abre consola (F12) para ver el error.");
  }
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function downloadFile() {
  const text = normalizeInput(els.text.value);
  if (!text) return setStatus("No hay nada que descargar. Genera un QR primero.");

  const format = els.format.value;
  const filenameSafe =
    text
      .slice(0, 32)
      .replace(/[^\w\-]+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "") || "qr";

  if (format === "svg") {
    if (!lastSvg) return setStatus("Genera el QR (SVG) antes de descargar.");
    const blob = new Blob([lastSvg], { type: "image/svg+xml;charset=utf-8" });
    triggerDownload(blob, `${filenameSafe}.svg`);
    setStatus("Descargado SVG.");
  } else {
    if (!lastDataUrl) return setStatus("Genera el QR (PNG) antes de descargar.");
    fetch(lastDataUrl)
      .then((r) => r.blob())
      .then((blob) => {
        triggerDownload(blob, `${filenameSafe}.png`);
        setStatus("Descargado PNG.");
      })
      .catch((e) => {
        console.error(e);
        setStatus("No se pudo descargar. Intenta de nuevo.");
      });
  }
}

function clearAll() {
  els.text.value = "";
  els.output.innerHTML = "";
  lastDataUrl = null;
  lastSvg = null;
  setStatus("Listo.");
}

els.generate.addEventListener("click", generateQR);
els.download.addEventListener("click", downloadFile);
els.clear.addEventListener("click", clearAll);

// Auto-generate (debounced)
let t = null;
function debounceGenerate() {
  if (!els.auto.checked) return;
  clearTimeout(t);
  t = setTimeout(generateQR, 200);
}

["input", "change"].forEach((evt) => {
  els.text.addEventListener(evt, debounceGenerate);
  els.size.addEventListener(evt, debounceGenerate);
  els.margin.addEventListener(evt, debounceGenerate);
  els.ecc.addEventListener(evt, debounceGenerate);
  els.dark.addEventListener(evt, debounceGenerate);
  els.light.addEventListener(evt, debounceGenerate);
});

els.format.addEventListener("change", generateQR);

setStatus("Escribe algo para generar el QR.");
