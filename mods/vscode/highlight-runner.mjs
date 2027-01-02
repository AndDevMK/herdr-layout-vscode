// Code Preview highlighter, run under Node by the editor mod:
//   node highlight-runner.mjs <language> <file> [temp]
// highlight.js turns the text into spans; they become per-line runs of semantic kinds
// the editor colors with syntaxColors(). Prints { rows: [[[kind, text], …], …], longest }.
// With "temp" the input is a scratch copy and is removed after reading.
import { readFileSync, unlinkSync } from "node:fs";
import hljs from "./vendor/highlight.min.mjs";

// Very large files arrive as plain lines from the mod; this is a second guard.
const MAX_HIGHLIGHT = 500000;
// A line with more runs than this (minified JSON, say) collapses to one plain run,
// keeping the number of drawn elements per line small.
const MAX_RUNS = 64;

const [language, file, mode] = process.argv.slice(2);

let text = "";
try {
  text = readFileSync(file, "utf8");
} finally {
  if (mode === "temp") { try { unlinkSync(file); } catch {} }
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

function parseHtml(html, tabSize) {
  const rows = [[]];
  let row = rows[0], col = 0, longest = 0;
  const push = (t, kind) => {
    if (!t) return;
    const last = row[row.length - 1];
    if (last && last.kind === kind) last.text += t;
    else row.push({ text: t, kind });
  };
  const emit = (t, kind) => {
    let buf = "";
    const flush = () => { if (buf) { push(buf, kind); col += buf.length; buf = ""; } };
    for (const ch of t) {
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
      } else buf += ch;
    }
    flush();
  };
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
  if (col > longest) longest = col;
  return { rows, longest };
}

function plainRows(src, tabSize) {
  const rows = [[]];
  let row = rows[0], col = 0, longest = 0;
  let buf = "";
  const flush = () => {
    if (!buf) return;
    const last = row[row.length - 1];
    if (last) last.text += buf;
    else row.push({ text: buf, kind: null });
    col += buf.length;
    buf = "";
  };
  for (const ch of src) {
    if (ch === "\n") {
      flush();
      if (col > longest) longest = col;
      rows.push(row = []);
      col = 0;
    } else if (ch === "\t") {
      flush();
      const n = Math.max(1, tabSize - (col % tabSize));
      row.push({ text: " ".repeat(n), kind: null });
      col += n;
    } else buf += ch;
  }
  flush();
  if (col > longest) longest = col;
  return { rows, longest };
}

function highlight(src, language, tabSize) {
  const clean = String(src ?? "").replace(/\r\n?/g, "\n");
  if (!language || clean.length > MAX_HIGHLIGHT || !hljs.getLanguage(language)) return plainRows(clean, tabSize);
  try {
    return parseHtml(hljs.highlight(clean, { language, ignoreIllegals: true }).value, tabSize);
  } catch {
    return plainRows(clean, tabSize);
  }
}

try {
  const tabSize = 4;
  const { rows, longest } = highlight(text, language, tabSize);
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].length > MAX_RUNS) rows[i] = [{ kind: null, text: rows[i].map((r) => r.text).join("") }];
  }
  process.stdout.write(JSON.stringify({
    rows: rows.map((row) => row.map((r) => [r.kind ?? "", r.text])),
    longest,
  }));
} catch (e) {
  process.stderr.write(String(e?.message ?? e));
  process.exitCode = 1;
}
