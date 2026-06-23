// build-html.js — produce a fully self-contained build/index.html.
//
// Downloads pdf-lib, pdf.js, and the pdf.js worker, then inlines them into the
// app so the packaged desktop app needs no internet at runtime. Run by
// `npm run build:html` (and automatically before `npm run dist` / `npm start`).

const fs = require("fs");
const path = require("path");
const https = require("https");

const PDFLIB_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js";
const PDFJS_URL  = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
const WORKER_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

const FONT_LINES = [
  '<link rel="preconnect" href="https://fonts.googleapis.com">',
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
  '<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">',
];

function get(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers: { "User-Agent": "collate-build/1.0" } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return get(res.headers.location).then(resolve, reject);
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        }
        let data = "";
        res.setEncoding("utf8");
        res.on("data", (c) => (data += c));
        res.on("end", () => resolve(data));
      })
      .on("error", reject);
  });
}

// Neutralise any </script ...> inside inlined JS so it can't close the tag early.
function escScript(js) {
  return js.replace(/<\/script/gi, "<\\/script");
}

function replaceOnce(html, find, replace, label) {
  if (!html.includes(find)) {
    throw new Error(`Could not find ${label} in src/pdf_organizer.html — did the file change?`);
  }
  return html.split(find).join(replace);
}

(async () => {
  const srcPath = path.join(__dirname, "..", "src", "pdf_organizer.html");
  let html = fs.readFileSync(srcPath, "utf8");

  console.log("Downloading libraries…");
  const [pdflib, pdfjs, worker] = await Promise.all([
    get(PDFLIB_URL),
    get(PDFJS_URL),
    get(WORKER_URL),
  ]);

  if (!pdflib.includes("PDFDocument")) throw new Error("pdf-lib download looked wrong.");
  if (!pdfjs.includes("GlobalWorkerOptions") && !pdfjs.includes("pdfjsLib"))
    throw new Error("pdf.js download looked wrong.");
  if (worker.length < 50000) throw new Error("pdf.js worker download looked too small.");

  // Inline the two <script src> libraries.
  html = replaceOnce(
    html,
    `<script src="${PDFLIB_URL}"></script>`,
    "<script>/* pdf-lib bundled */\n" + escScript(pdflib) + "\n</script>",
    "the pdf-lib script tag"
  );
  html = replaceOnce(
    html,
    `<script src="${PDFJS_URL}"></script>`,
    "<script>/* pdf.js bundled */\n" + escScript(pdfjs) + "\n</script>",
    "the pdf.js script tag"
  );

  // Worker -> data: URL. The app fetches the worker URL and wraps it in a blob;
  // fetching a data: URL works offline, so only the URL string needs to change.
  const dataUrl = "data:text/javascript;base64," + Buffer.from(worker, "utf8").toString("base64");
  html = replaceOnce(html, WORKER_URL, dataUrl, "the pdf.js worker URL");

  // Drop the Google Fonts links (cosmetic; CSS falls back to the system stack).
  for (const line of FONT_LINES) html = html.split(line).join("");

  // Safety: nothing external should remain.
  const external = (html.match(/https?:\/\/[^\s"')]+/g) || []).filter(
    (u) => u.includes("cdnjs.cloudflare.com") || u.includes("fonts.google") || u.includes("fonts.gstatic")
  );
  if (external.length) throw new Error("External references still present: " + external.slice(0, 3).join(", "));

  const outDir = path.join(__dirname, "..", "build");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), html);
  console.log(`Wrote build/index.html (${(html.length / 1048576).toFixed(1)} MB, self-contained).`);
})().catch((e) => {
  console.error("Build failed:", e.message);
  process.exit(1);
});
