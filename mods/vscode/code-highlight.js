// The Code Preview's language rules. Highlighting itself runs under Node in
// highlight-runner.mjs: highlight.js can't finish inside Herdr's script time budget.
// No Herdr imports, so Node can test it too.

// Very large files keep plain lines: highlighting them would only add latency.
export const CODE_HIGHLIGHT_MAX = 500000;

// highlight.js language names and aliases (v11.13.0, all languages), for checking
// whether a grammar exists without loading the bundle in the mod.
const HLJS_LANGS = new Set((
  "1c abnf accesslog actionscript ada ado adoc ahk angelscript apache apacheconf applescript arcade " +
  "arduino arm armasm as asc asciidoc aspectj atom autohotkey autoit avrasm awk axapta bash basic bat " +
  "batch bf bind bnf brainfuck c c# c++ cal capnp capnproto cc ceylon cjs clean clj clojure " +
  "clojure-repl cls cmake cmake.in cmd coffee coffeescript console coq cos cpp cr craftcms crm crmsh " +
  "crystal cs csharp cson csp css cts cxx d dart dcl delphi desktop dfm diff django dns do docker " +
  "dockerfile dos dpr dsconfig dst dts dust ebnf edn elixir elm erb erl erlang erlang-repl ex excel exs " +
  "f# f90 f95 feature fix flix fortran freedesktop fs fsharp gams gauss gcode gemspec gherkin glsl gml " +
  "gms go golang golo gql gradle graph graphql groovy gss gyp h h++ haml handlebars haskell haxe hbs hh " +
  "hpp hs hsp html html.handlebars html.hbs htmlbars http https hx hxx hy hylang i7 iced icl inform7 " +
  "ini ino instances ipython irb irpf90 isbl java javascript jboss-cli jinja jldoctest js json json5 " +
  "jsonc jsp jsx julia julia-repl k kdb kotlin kt ktm kts ktx lasso lassoscript latex ldif leaf less " +
  "lisp livecodeserver livescript llvm ls lsl lua m mak make makefile markdown mathematica matlab " +
  "maxima md mel mercury mikrotik mips mipsasm mizar mjs mk mkd mkdown ml mm mma mojolicious monkey moo " +
  "moon moonscript mts n1ql nc nestedtext nginx nginxconf nim nix nixos node-repl nsis nt obj-c obj-c++ " +
  "objc objective-c++ objectivec ocaml odin odinlang openscad osascript oxygene p21 parser3 pas pascal " +
  "patch pb pbi pcmk pde perl pf pf.conf pgsql php php-template pl plaintext plist pluto pm podspec " +
  "pony postgres postgresql powershell pp processing profile prolog properties proto protobuf ps ps1 " +
  "puppet purebasic pwsh py pycon python python-repl q qml qt r rb re reasonml rib roboconf rocq " +
  "routeros rs rsl rss ruby ruleslanguage rust sas scad scala scheme sci scilab scm scss sh shell " +
  "shellsession smali smalltalk sml sqf sql st stan stanfuncs stata step step21 stp styl stylus subunit " +
  "sv svg svh swift systemd taggerscript tao tap tcl tex text thor thrift tk toml tp ts tsx twig txt " +
  "typescript v vala vb vbnet vbs vbscript vbscript-html verilog vhdl vim wasm wildfly-cli wl wren wsf " +
  "x++ x86asm xhtml xjb xl xls xlsx xml xpath xq xqm xquery xsd xsl yaml yml zep zephir zone zsh"
).split(" "));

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
    if (key && HLJS_LANGS.has(String(key).toLowerCase())) return key;
  }
  return null;
}

// Plain lines, used before the runner answers and when Node isn't there. Lines split with
// native string ops so even a very large file stays well inside the script's time budget.
function expandTabs(line, tabSize) {
  let out = "";
  let col = 0;
  for (const ch of line) {
    if (ch === "\t") {
      const n = Math.max(1, tabSize - (col % tabSize));
      out += " ".repeat(n);
      col += n;
    } else {
      out += ch;
      col++;
    }
  }
  return out;
}

export function plainRows(text, tabSize = 4) {
  const lines = String(text ?? "").replace(/\r\n?/g, "\n").split("\n");
  let longest = 0;
  const rows = lines.map((line) => {
    const shown = line.includes("\t") ? expandTabs(line, tabSize) : line;
    if (shown.length > longest) longest = shown.length;
    return [{ text: shown, kind: null }];
  });
  return { rows, longest };
}
