// Markdown headings -> the outline the preview's table of contents shows. The preview itself is one
// TextView, so the headings are read from the Markdown source: fenced code, HTML comments and
// candidates that are not headings are skipped. Each heading also starts a section of the source,
// rendered as its own TextView so its height can be measured and the preview can jump to it.

const HTML_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " " };

// The heading text as the preview shows it: images keep their alt text, links their label, and
// emphasis markers and HTML tags disappear.
function displayText(raw) {
  let s = raw;
  s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
  s = s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  s = s.replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1");
  s = s.replace(/<((?:https?|mailto):[^>]+)>/g, "$1");
  s = s.replace(/<\/?[A-Za-z][^>]*>/g, "");
  s = s.replace(/`+([^`]*)`+/g, "$1");
  s = s.replace(/~~([^~]+)~~/g, "$1");
  s = s.replace(/\*\*\*([^*]+)\*\*\*/g, "$1");
  s = s.replace(/\*\*([^*]+)\*\*/g, "$1");
  s = s.replace(/\*([^*]+)\*/g, "$1");
  s = s.replace(/(^|[\s(])___([^_]+)___(?=[\s).,;:!?]|$)/g, "$1$2");
  s = s.replace(/(^|[\s(])__([^_]+)__(?=[\s).,;:!?]|$)/g, "$1$2");
  s = s.replace(/(^|[\s(])_([^_]+)_(?=[\s).,;:!?]|$)/g, "$1$2");
  s = s.replace(/\\([\\`*_{}[\]()#+\-.!~|])/g, "$1");
  s = s.replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, (m, key) => {
    if (key[0] === "#") {
      const n = key[1].toLowerCase() === "x" ? parseInt(key.slice(2), 16) : parseInt(key.slice(1), 10);
      try { return Number.isFinite(n) ? String.fromCodePoint(n) : m; } catch { return m; }
    }
    return HTML_ENTITIES[key.toLowerCase()] ?? m;
  });
  return s.replace(/\s+/g, " ").trim();
}

// Scan the source for ATX (`## Title`) and setext (underlined) headings outside code fences and
// HTML comments. Offsets are UTF-16 positions in `text`.
function scanHeadings(text) {
  const headings = [];
  const len = text.length;
  let i = 0, fence = null, comment = false;
  let prev = { eligible: false, line: "", lineStart: 0 };

  while (i <= len) {
    let nl = text.indexOf("\n", i);
    if (nl < 0) nl = len;
    const rawLine = text.slice(i, nl);
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    const lineStart = i;

    if (comment) {
      if (line.includes("-->")) comment = false;
      i = nl + 1;
      prev = { eligible: false, line: "", lineStart: 0 };
      continue;
    }

    if (fence) {
      const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
      if (close && close[1][0] === fence.ch && close[1].length >= fence.len) fence = null;
      i = nl + 1;
      prev = { eligible: false, line: "", lineStart: 0 };
      continue;
    }

    // An HTML comment block hides everything up to its close.
    if (/^ {0,3}<!--/.test(line)) {
      if (!line.includes("-->", line.indexOf("<!--") + 4)) comment = true;
      i = nl + 1;
      prev = { eligible: false, line: "", lineStart: 0 };
      continue;
    }

    const openFence = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (openFence && !(openFence[1][0] === "`" && line.slice(openFence[0].length).includes("`"))) {
      fence = { ch: openFence[1][0], len: openFence[1].length };
      i = nl + 1;
      prev = { eligible: false, line: "", lineStart: 0 };
      continue;
    }

    // Setext heading: the line before a `===` or `---` underline.
    const setext = /^ {0,3}(=+|-+)[ \t]*$/.exec(line);
    if (setext && prev.eligible) {
      const display = displayText(prev.line);
      if (display) {
        const lead = prev.line.length - prev.line.trimStart().length;
        headings.push({
          level: setext[1][0] === "=" ? 1 : 2,
          text: display,
          lineStart: prev.lineStart,
          markStart: prev.lineStart + lead,
          markEnd: prev.lineStart + prev.line.trimEnd().length,
          blockEnd: Math.min(len, nl + 1),
        });
      }
      i = nl + 1;
      prev = { eligible: false, line: "", lineStart: 0 };
      continue;
    }

    const atx = /^( {0,3})(#{1,6})(?:[ \t]+(.*?))?[ \t]*$/.exec(line);
    if (atx) {
      let raw = atx[3] ?? "";
      // A closing sequence of `#`s is not part of the title.
      raw = raw.replace(/[ \t]+#+[ \t]*$/, "");
      const display = displayText(raw);
      if (display) {
        const lead = atx[1].length;
        headings.push({
          level: atx[2].length,
          text: display,
          lineStart,
          markStart: lineStart + lead,
          markEnd: lineStart + line.trimEnd().length,
          blockEnd: Math.min(len, nl + 1),
        });
      }
      i = nl + 1;
      prev = { eligible: false, line: "", lineStart: 0 };
      continue;
    }

    const trimmed = line.trim();
    const plain = trimmed.length > 0 && !/^ {0,3}(>|\|)/.test(line) &&
      !/^ {0,3}([-+*][ \t]+|\d{1,9}[.)][ \t]+)/.test(line) &&
      !/^ {0,3}([-*_][ \t]*){3,}$/.test(line) &&
      !/^ {0,3}\[[^\]]+\]:/.test(line);
    prev = { eligible: plain, line, lineStart };
    i = nl + 1;
  }
  return headings;
}

/** The outline entries and the section source of each heading. */
export function parseToc(text) {
  const headings = scanHeadings(text);
  const base = headings.length ? Math.min(...headings.map((h) => h.level)) : 1;
  const counts = new Map();
  const entries = headings.map((h, index) => {
    const stem = `${h.level}:${h.text}`;
    const n = counts.get(stem) ?? 0;
    counts.set(stem, n + 1);
    return { ...h, index, depth: h.level - base, key: n ? `${stem}#${n}` : stem, hasChildren: false, section: 0 };
  });
  for (let i = 0; i < entries.length; i++) {
    entries[i].hasChildren = i + 1 < entries.length && entries[i + 1].level > entries[i].level;
  }

  const sections = [];
  if (!entries.length) {
    if (text.trim()) sections.push({ md: text, heading: -1 });
    return { entries, sections };
  }
  const firstStart = entries[0].lineStart;
  if (text.slice(0, firstStart).trim()) sections.push({ md: text.slice(0, firstStart), heading: -1 });
  entries.forEach((entry, i) => {
    const end = i + 1 < entries.length ? entries[i + 1].lineStart : text.length;
    entry.section = sections.length;
    entry.localStart = entry.markStart - entry.lineStart;
    entry.localEnd = entry.markEnd - entry.lineStart;
    entry.headingOnly = !text.slice(entry.blockEnd, end).trim();
    sections.push({ md: text.slice(entry.lineStart, end), heading: i });
  });
  return { entries, sections };
}

// Entries hidden inside a collapsed section: everything after it that is deeper than it, up to the
// next entry at its level or above.
export function hiddenIndices(entries, collapsed) {
  const hidden = new Set();
  let collapsedLevel = null;
  entries.forEach((entry, i) => {
    if (collapsedLevel !== null && entry.level > collapsedLevel) {
      hidden.add(i);
      return;
    }
    collapsedLevel = collapsed.has(entry.key) ? entry.level : null;
  });
  return hidden;
}

// The sections containing `index`, closest first (the same walk the reference plugin's outline uses).
export function ancestorIndices(entries, index) {
  const ancestors = new Set();
  if (index < 0) return ancestors;
  let level = entries[index].level;
  for (let i = index - 1; i >= 0 && level > 1; i--) {
    if (entries[i].level < level) {
      ancestors.add(i);
      level = entries[i].level;
    }
  }
  return ancestors;
}
