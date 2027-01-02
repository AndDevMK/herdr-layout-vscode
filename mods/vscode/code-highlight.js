// Code Preview syntax: highlight.js (vendored in full) turns the text into spans; here they
// become per-line runs of semantic kinds the editor colors with syntaxColors().
// No Herdr imports, so Node can test it too.
import hljs from "./vendor/highlight.min.mjs";

// Very large files skip highlighting; lines come back plain.
const MAX_HIGHLIGHT = 500000;

// Extensions whose highlight.js lookup needs a hand (missing aliases or ambiguous targets).
const EXT_ALIASES = {
  htm: "xml", vue: "xml", svelte: "xml", svg: "xml",
  pyi: "python", fish: "bash", ml: "ocaml", mli: "ocaml",
  csx: "csharp", m: "objectivec", md: "markdown", mdx: "markdown",
};

// The highlight.js language for a Code Preview of this file, or null when the native
// editor should stay (plain text, no extension, or no grammar for that extension).
export function previewLanguage(name, langId) {
  const base = String(name ?? "").toLowerCase();
  if (base === "dockerfile" || base.startsWith("dockerfile.")) return "dockerfile";
  if (base === "makefile" || base === "gnumakefile" || base.startsWith("makefile.")) return "makefile";
  const ext = base.includes(".") ? base.split(".").pop() : "";
  if (!ext || ext === "txt" || ext === "text") return null;
  for (const key of [EXT_ALIASES[ext], ext, langId]) {
    if (key && hljs.getLanguage(key)) return key;
  }
  return null;
}

const KIND = {
  keyword: "keyword", "keyword-operator": "keyword",
  string: "string", regexp: "string",
  comment: "comment",
  number: "number",
  literal: "boolean",
  built_in: "type", type: "type",
  variable: "variable", "variable.language": "variable", params: "variable",
  property: "variable", attribute: "variable",
  meta: "meta", doctag: "meta",
  subst: "escape",
  punctuation: "punctuation", operator: "operator",
  tag: "keyword", name: "keyword", "selector-tag": "keyword", "selector-pseudo": "keyword",
  "selector-id": "function", "selector-class": "function",
  attr: "variable", symbol: "constant", bullet: "constant",
  link: "string", addition: "string", deletion: "string",
};

// `hljs-title function_`, `hljs-title class_`, or a plain class name; unknown classes
// inherit the enclosing kind (e.g. markdown inside a doc comment stays a comment).
function kindOf(classes, parent) {
  if (!classes) return parent;
  const parts = classes.split(/\s+/);
  if (parts.includes("function_")) return "function";
  if (parts.includes("class_")) return "type";
  for (const p of parts) {
    const name = p.startsWith("hljs-") ? p.slice(5) : p;
    if (name === "title") continue;
    if (KIND[name]) return KIND[name];
  }
  if (parts.includes("hljs-title") || parts.includes("title")) return "function";
  return parent;
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
function decode(s) {
  if (s.indexOf("&") < 0) return s;
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, e) => {
    if (e[0] === "#") {
      const cp = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : m;
    }
    return ENTITIES[e] ?? m;
  });
}

function makeRows(tabSize) {
  let rows = [[]];
  let row = rows[0];
  let col = 0;
  let longest = 0;
  const push = (text, kind) => {
    if (!text) return;
    const last = row[row.length - 1];
    if (last && last.kind === kind) last.text += text;
    else row.push({ text, kind });
  };
  const emit = (text, kind) => {
    let buf = "";
    const flush = () => {
      if (!buf) return;
      push(buf, kind);
      col += buf.length;
      buf = "";
    };
    for (const ch of text) {
      if (ch === "\n") {
        flush();
        if (col > longest) longest = col;
        rows.push(row = []);
        col = 0;
      } else if (ch === "\t") {
        flush();
        const n = Math.max(1, tabSize - (col % tabSize));
        push(" ".repeat(n), kind);
        col += n;
      } else {
        buf += ch;
      }
    }
    flush();
  };
  const done = () => {
    if (col > longest) longest = col;
    return { rows, longest };
  };
  return { emit, done };
}

function plainRows(src, tabSize) {
  const { emit, done } = makeRows(tabSize);
  emit(src, null);
  return done();
}

function parseHtml(html, tabSize) {
  const { emit, done } = makeRows(tabSize);
  const stack = [null];
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt !== i) {
      const end = lt < 0 ? html.length : lt;
      emit(decode(html.slice(i, end)), stack[stack.length - 1]);
      i = end;
      continue;
    }
    const close = html[i + 1] === "/";
    const gt = html.indexOf(">", i);
    if (gt < 0) { emit(decode(html.slice(i)), stack[stack.length - 1]); break; }
    if (close) {
      if (stack.length > 1) stack.pop();
    } else {
      const tag = html.slice(i + 1, gt);
      const m = /class="([^"]*)"/.exec(tag);
      stack.push(kindOf(m ? m[1] : "", stack[stack.length - 1]));
    }
    i = gt + 1;
  }
  return done();
}

// Returns { rows: [[{ text, kind }]], longest } where kind is a syntaxColors() slot
// (keyword, string, comment, function, type, number, constant, variable, boolean,
// escape, meta) or null for plain text.
export function highlightCode(text, language, tabSize = 4) {
  const src = String(text ?? "").replace(/\r\n?/g, "\n");
  if (!language || src.length > MAX_HIGHLIGHT || !hljs.getLanguage(language)) return plainRows(src, tabSize);
  try {
    const html = hljs.highlight(src, { language, ignoreIllegals: true }).value;
    return parseHtml(html, tabSize);
  } catch {
    return plainRows(src, tabSize);
  }
}
