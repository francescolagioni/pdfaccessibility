// Free browser check for PDF Accessibility Checker: three yes/no answers, nothing more.
// Runs only in this browser: the file is read with File.arrayBuffer() and parsed by a
// local copy of pdf.js (Apache-2.0). Nothing is sent anywhere; the page CSP allows 'self' only.
//
// What each answer uses (all public pdf.js 6 API, which resolves object streams and
// compressed xref tables, so no byte scanning of the file):
//   Tags      getMetadata().hasStructTree   = the catalog has /StructTreeRoot (yes/no).
//             Then page.getStructTree() on up to the first 50 pages: when no page returns
//             any tag, the tree is not linked to the page content (no ParentTree /
//             StructParents, or an empty /K) and the answer says only that a structure tree
//             exists, with a note that no tag is linked to the page text. The answer stays "yes".
//   Language  getMetadata().info.Language   = the catalog /Lang string (null when absent
//             or not a string). The value is shown as written; it is not validated.
//   Title     getMetadata().info.Title      = /Title in the document info dictionary,
//             or getMetadata().metadata.get("dc:title") = the XMP title.
//             getViewerPreferences() (a Map, or null) .get("DisplayDocTitle") = whether the
//             file asks the viewer to show that title instead of the file name. A missing key
//             counts as false: viewers then show the file name.
import * as pdfjsLib from "./pdfjs/pdf.mjs";

const BASE = new URL("./pdfjs/", import.meta.url).href;
pdfjsLib.GlobalWorkerOptions.workerSrc = BASE + "pdf.worker.mjs";

const SIZE_LIMIT = 50 * 1024 * 1024;
const TREE_PAGES = 50;

const T = {
  en: {
    choose: "Choose a PDF", drop: "or drop it here", reading: "Reading…",
    notPdf: "This is not a PDF.", empty: "This file is empty.", big: "Over 50 MB: too large for the browser tool.",
    locked: "This PDF is password-protected. It can't be opened here.", broken: "This PDF could not be read.",
    yes: "Yes", no: "No",
    tags: "Tags", lang: "Document language", title: "Title",
    tagsYes: "The file has a structure tree with tags.", tagsNo: "No structure tree: a screen reader gets no headings, lists or reading order.",
    tagsTree: "The file has a structure tree.", tagsLoose: "But no tag is linked to the text on the pages.",
    langYes: (v) => "Declared as “" + v + "”.", langNo: "No language declared: a screen reader has to guess how to pronounce the text.",
    titleYes: (v) => "“" + v + "”.", titleNo: "No title: apps and screen readers show the file name instead.",
    shown: "The file asks viewers to show this title instead of the file name.",
    notShown: "The file does not ask viewers to show this title, so many show the file name.",
    only: "These are three basics only. A file can pass all three and still be hard to use.",
    getApp: "To see every problem and where it is, get the app.",
    summary: (n) => n + " of 3 basics present."
  },
  it: {
    choose: "Scegli un PDF", drop: "oppure trascinalo qui", reading: "Lettura…",
    notPdf: "Questo file non è un PDF.", empty: "Il file è vuoto.", big: "Oltre 50 MB: troppo grande per lo strumento nel browser.",
    locked: "Il PDF è protetto da password: qui non si apre.", broken: "Impossibile leggere questo PDF.",
    yes: "Sì", no: "No",
    tags: "Tag", lang: "Lingua del documento", title: "Titolo",
    tagsYes: "Il file ha una struttura con i tag.", tagsNo: "Nessuna struttura: un lettore di schermo non trova titoli, elenchi né ordine di lettura.",
    tagsTree: "Il file ha una struttura.", tagsLoose: "Però nessun tag è collegato al testo delle pagine.",
    langYes: (v) => "Dichiarata come “" + v + "”.", langNo: "Nessuna lingua dichiarata: un lettore di schermo deve indovinare come pronunciare il testo.",
    titleYes: (v) => "“" + v + "”.", titleNo: "Nessun titolo: app e lettori di schermo mostrano il nome del file.",
    shown: "Il file chiede di mostrare questo titolo al posto del nome del file.",
    notShown: "Il file non chiede di mostrare questo titolo, quindi molti programmi mostrano il nome del file.",
    only: "Sono solo tre basi. Un file può averle tutte e tre ed essere comunque difficile da usare.",
    getApp: "Per vedere ogni problema e dove si trova, scarica l'app.",
    summary: (n) => n + " basi su 3 presenti."
  },
  de: {
    choose: "PDF wählen", drop: "oder hierher ziehen", reading: "Wird gelesen…",
    notPdf: "Das ist keine PDF-Datei.", empty: "Die Datei ist leer.", big: "Über 50 MB: zu groß für das Browser-Werkzeug.",
    locked: "Diese PDF ist passwortgeschützt und lässt sich hier nicht öffnen.", broken: "Diese PDF konnte nicht gelesen werden.",
    yes: "Ja", no: "Nein",
    tags: "Tags", lang: "Dokumentsprache", title: "Titel",
    tagsYes: "Die Datei hat einen Strukturbaum mit Tags.", tagsNo: "Kein Strukturbaum: Ein Screenreader findet keine Überschriften, Listen und keine Lesereihenfolge.",
    tagsTree: "Die Datei hat einen Strukturbaum.", tagsLoose: "Aber kein Tag ist mit dem Text auf den Seiten verknüpft.",
    langYes: (v) => "Angegeben als „" + v + "“.", langNo: "Keine Sprache angegeben: Ein Screenreader muss raten, wie er den Text ausspricht.",
    titleYes: (v) => "„" + v + "“.", titleNo: "Kein Titel: Apps und Screenreader zeigen stattdessen den Dateinamen.",
    shown: "Die Datei verlangt, dass dieser Titel statt des Dateinamens angezeigt wird.",
    notShown: "Die Datei verlangt nicht, dass dieser Titel angezeigt wird, also zeigen viele Programme den Dateinamen.",
    only: "Das sind nur drei Grundlagen. Eine Datei kann alle drei haben und trotzdem schwer nutzbar sein.",
    getApp: "Jedes Problem und wo es steckt, zeigt Ihnen die App.",
    summary: (n) => n + " von 3 Grundlagen vorhanden."
  },
  fr: {
    choose: "Choisir un PDF", drop: "ou déposez-le ici", reading: "Lecture…",
    notPdf: "Ce fichier n'est pas un PDF.", empty: "Ce fichier est vide.", big: "Plus de 50 Mo : trop lourd pour l'outil du navigateur.",
    locked: "Ce PDF est protégé par un mot de passe : il ne s'ouvre pas ici.", broken: "Impossible de lire ce PDF.",
    yes: "Oui", no: "Non",
    tags: "Balises", lang: "Langue du document", title: "Titre",
    tagsYes: "Le fichier a un arbre de structure avec des balises.", tagsNo: "Pas d'arbre de structure : un lecteur d'écran ne trouve ni titres, ni listes, ni ordre de lecture.",
    tagsTree: "Le fichier a un arbre de structure.", tagsLoose: "Mais aucune balise n’est reliée au texte des pages.",
    langYes: (v) => "Déclarée comme « " + v + " ».", langNo: "Aucune langue déclarée : un lecteur d'écran doit deviner comment prononcer le texte.",
    titleYes: (v) => "« " + v + " ».", titleNo: "Pas de titre : les apps et les lecteurs d'écran affichent le nom du fichier.",
    shown: "Le fichier demande d'afficher ce titre à la place du nom du fichier.",
    notShown: "Le fichier ne demande pas d'afficher ce titre, donc beaucoup de logiciels affichent le nom du fichier.",
    only: "Ce ne sont que trois bases. Un fichier peut les avoir toutes les trois et rester difficile à utiliser.",
    getApp: "Pour voir chaque problème et où il se trouve, téléchargez l'app.",
    summary: (n) => n + " bases sur 3 présentes."
  },
  es: {
    choose: "Elegir un PDF", drop: "o suéltelo aquí", reading: "Leyendo…",
    notPdf: "Este archivo no es un PDF.", empty: "El archivo está vacío.", big: "Más de 50 MB: demasiado grande para la herramienta del navegador.",
    locked: "Este PDF tiene contraseña: aquí no se puede abrir.", broken: "No se ha podido leer este PDF.",
    yes: "Sí", no: "No",
    tags: "Etiquetas", lang: "Idioma del documento", title: "Título",
    tagsYes: "El archivo tiene un árbol de estructura con etiquetas.", tagsNo: "Sin árbol de estructura: un lector de pantalla no encuentra títulos, listas ni orden de lectura.",
    tagsTree: "El archivo tiene un árbol de estructura.", tagsLoose: "Pero ninguna etiqueta está vinculada al texto de las páginas.",
    langYes: (v) => "Declarado como «" + v + "».", langNo: "Ningún idioma declarado: un lector de pantalla tiene que adivinar cómo pronunciar el texto.",
    titleYes: (v) => "«" + v + "».", titleNo: "Sin título: las apps y los lectores de pantalla muestran el nombre del archivo.",
    shown: "El archivo pide mostrar este título en lugar del nombre del archivo.",
    notShown: "El archivo no pide mostrar este título, así que muchos programas muestran el nombre del archivo.",
    only: "Son solo tres aspectos básicos. Un archivo puede tener los tres y seguir siendo difícil de usar.",
    getApp: "Para ver cada problema y dónde está, descargue la app.",
    summary: (n) => n + " de 3 aspectos básicos presentes."
  }
};

const root = document.getElementById("chk");
const L = T[(document.documentElement.lang || "en").slice(0, 2)] || T.en;
const STORE = root.dataset.store;
const zone = root.querySelector(".drop");
const input = zone.querySelector("input[type=file]");
const fileLine = zone.querySelector(".drop-file");
const result = root.querySelector(".chk-result");
const live = root.querySelector(".chk-live");

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function clean(s) { return typeof s === "string" ? s.replace(/[\x00-\x1f]+/g, " ").trim() : ""; }
function short(s) { return s.length > 120 ? s.slice(0, 117) + "…" : s; }

// Tags: /StructTreeRoot decides the answer; the page trees only add the "not linked" note.
async function readTags(doc, hasStructTree) {
  if (!hasStructTree) return "no";
  const n = Math.min(doc.numPages, TREE_PAGES);
  for (let p = 1; p <= n; p++) {
    try {
      const page = await doc.getPage(p);
      const tree = await page.getStructTree();
      page.cleanup();
      if (tree && tree.children && tree.children.length) return "yes";
    } catch (e) { /* a broken page: try the next one */ }
  }
  // Tags may start after page 50 in a long file: the tree exists, so do not say "no".
  return doc.numPages > TREE_PAGES ? "yes" : "loose";
}

async function inspect(doc) {
  const meta = await doc.getMetadata();
  const info = meta.info || {};
  const tags = await readTags(doc, !!meta.hasStructTree);
  const lang = clean(info.Language);
  let title = clean(info.Title);
  if (!title && meta.metadata) title = clean(meta.metadata.get("dc:title"));
  let display = null;
  try {
    const vp = await doc.getViewerPreferences();
    display = !!(vp && (vp.get ? vp.get("DisplayDocTitle") : vp.DisplayDocTitle));
  } catch (e) { display = null; }
  return { tags, lang, title, display };
}

function row(ok, label, detail, extra) {
  const r = el("div", "ans " + (ok ? "ans-yes" : "ans-no"));
  const w = el("p", "ans-w", ok ? L.yes : L.no);
  const t = el("div", "ans-t");
  t.append(el("p", "ans-k", label), el("p", "ans-d", detail));
  if (extra) t.append(el("p", "ans-x", extra));
  r.append(w, t);
  return r;
}

function show(r) {
  const oks = [r.tags !== "no", !!r.lang, !!r.title];
  const n = oks.filter(Boolean).length;
  const list = el("div", "ans-list");
  list.append(
    row(oks[0], L.tags, r.tags === "loose" ? L.tagsTree : (oks[0] ? L.tagsYes : L.tagsNo), r.tags === "loose" ? L.tagsLoose : null),
    row(oks[1], L.lang, oks[1] ? L.langYes(short(r.lang)) : L.langNo),
    row(oks[2], L.title, oks[2] ? L.titleYes(short(r.title)) : L.titleNo,
        oks[2] && r.display !== null ? (r.display ? L.shown : L.notShown) : null)
  );
  const only = el("p", "chk-only", L.only + " ");
  const a = el("a", null, L.getApp); a.href = STORE; only.append(a);
  result.replaceChildren(el("p", "sr", L.summary(n)), list, only);
  result.dataset.answers = oks.map(x => x ? "1" : "0").join("");
  live.textContent = L.summary(n) + " " + [L.tags, L.lang, L.title].map((k, i) => k + ": " + (oks[i] ? L.yes : L.no)).join(", ") + ".";
}

function fail(msg) {
  zone.classList.add("bad"); zone.classList.remove("full");
  fileLine.textContent = msg; live.textContent = msg;
}

let gen = 0;
async function load(file) {
  const tok = ++gen;
  result.replaceChildren(); delete result.dataset.answers; zone.classList.remove("bad", "full");
  if (!file) return;
  if (file.size === 0) return fail(L.empty);
  if (file.size > SIZE_LIMIT) return fail(L.big);
  fileLine.textContent = L.reading;
  let task;
  try {
    const buf = new Uint8Array(await file.arrayBuffer());
    if (tok !== gen) return;
    const head = new TextDecoder("latin1").decode(buf.subarray(0, 1024));
    if (head.indexOf("%PDF-") < 0) return fail(L.notPdf);
    task = pdfjsLib.getDocument({ data: buf, cMapUrl: BASE + "cmaps/", cMapPacked: true,
      standardFontDataUrl: BASE + "standard_fonts/", isEvalSupported: false, disableFontFace: true, useSystemFonts: false });
    const doc = await task.promise;
    const r = await inspect(doc);
    task.destroy();
    if (tok !== gen) return;
    zone.classList.add("full");
    fileLine.textContent = file.name;
    show(r);
  } catch (e) {
    if (task) task.destroy();
    if (tok !== gen) return;
    fail(e && e.name === "PasswordException" ? L.locked : L.broken);
  }
}

zone.querySelector(".drop-btn").textContent = L.choose;
zone.querySelector(".drop-hint").textContent = L.drop;
input.addEventListener("change", () => { load(input.files[0]); input.value = ""; });
zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("over"); });
zone.addEventListener("dragleave", () => zone.classList.remove("over"));
zone.addEventListener("drop", (e) => { e.preventDefault(); zone.classList.remove("over"); const f = e.dataTransfer.files[0]; if (f) load(f); });
// keep the browser from opening a PDF dropped just outside the zone
window.addEventListener("dragover", (e) => e.preventDefault());
window.addEventListener("drop", (e) => e.preventDefault());
root.classList.add("ready");
