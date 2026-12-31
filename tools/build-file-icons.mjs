// Builds the file and folder icons of the mod from a checkout of vscode-icons
// (https://github.com/vscode-icons/vscode-icons, MIT).
//
//   npx --yes tsx tools/build-file-icons.mjs /path/to/vscode-icons
//
// It reads vscode-icons' manifest sources (supportedExtensions.ts, supportedFolders.ts),
// applies the same rules as its ManifestBuilder (default preset: disabled entries skipped,
// entries sorted by icon name so later ones win, globs expanded, language extensions and
// file names added first and overwritten by explicit ones), copies the icons that are
// actually used into mods/vscode/fileicons/svg, and writes mods/vscode/fileicons/icons.js.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, copyFileSync, writeFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const source = resolve(process.argv[2] ?? "");
if (!existsSync(join(source, "src/iconsManifest/supportedExtensions.ts"))) {
  console.error("Usage: npx --yes tsx tools/build-file-icons.mjs /path/to/vscode-icons");
  process.exit(1);
}

const { extensions: fileCollection } = await import(pathToFileURL(join(source, "src/iconsManifest/supportedExtensions.ts")).href);
const { extensions: folderCollection } = await import(pathToFileURL(join(source, "src/iconsManifest/supportedFolders.ts")).href);

const iconDir = join(source, "icons");
const icons = new Set(readdirSync(iconDir).filter((f) => f.endsWith(".svg")));
const has = (name) => icons.has(name);

const byIcon = (list) => [...list].sort((a, b) => (a.icon < b.icon ? -1 : a.icon > b.icon ? 1 : 0));
const stripDot = (s) => (s.startsWith(".") ? s.slice(1) : s);
const lower = (s) => s.toLowerCase();

// vscode-icons' manifestBuilder: file names, file extensions and language-derived keys.
const langNames = {}, langExts = {};
const fileNames = {}, fileExts = {};
const lightFiles = new Set();
const missing = [];

// Languages go first (they are the low-priority fallback); explicit names/extensions overwrite.
for (const entry of byIcon(fileCollection.supported.filter((e) => !e.disabled && e.icon))) {
  for (const lang of entry.languages ?? []) {
    for (const name of lang.knownFilenames ?? []) langNames[lower(name)] = entry.icon;
    for (const ext of lang.knownExtensions ?? []) langExts[lower(stripDot(ext))] = entry.icon;
  }
}
for (const entry of byIcon(fileCollection.supported.filter((e) => !e.disabled && e.icon))) {
  const key = entry.icon;
  if (!has(`file_type_${key}.svg`)) { missing.push(`file:${key}`); continue; }
  if (has(`file_type_light_${key}.svg`)) lightFiles.add(key);
  const put = (value) => {
    if (entry.filename) fileNames[lower(value)] = key;
    else fileExts[lower(stripDot(value))] = key;
  };
  for (const value of entry.extensions ?? []) put(value);
  if (entry.filenamesGlob?.length && entry.extensionsGlob?.length) {
    for (const name of entry.filenamesGlob) for (const ext of entry.extensionsGlob) put(`${name}.${ext}`);
  }
}

const folderNames = {};
const lightFolders = new Set();
for (const entry of byIcon(folderCollection.supported.filter((e) => !e.disabled && e.icon))) {
  const key = entry.icon;
  if (!has(`folder_type_${key}.svg`) || !has(`folder_type_${key}_opened.svg`)) { missing.push(`folder:${key}`); continue; }
  if (has(`folder_type_light_${key}.svg`) && has(`folder_type_light_${key}_opened.svg`)) lightFolders.add(key);
  for (const name of entry.extensions ?? []) folderNames[lower(name)] = key;
}

// Explicit file entries win over language-derived ones.
for (const [k, v] of Object.entries(langNames)) if (!(k in fileNames)) fileNames[k] = v;
for (const [k, v] of Object.entries(langExts)) if (!(k in fileExts)) fileExts[k] = v;

const sorted = (obj) => Object.fromEntries(Object.entries(obj).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

// Collect the icon files the maps refer to.
const used = new Set([
  "default_file.svg", "default_folder.svg", "default_folder_opened.svg",
  "default_root_folder.svg", "default_root_folder_opened.svg",
]);
for (const key of new Set([...Object.values(fileNames), ...Object.values(fileExts)])) {
  used.add(`file_type_${key}.svg`);
  if (lightFiles.has(key)) used.add(`file_type_light_${key}.svg`);
}
for (const key of new Set(Object.values(folderNames))) {
  for (const name of [`folder_type_${key}.svg`, `folder_type_${key}_opened.svg`]) used.add(name);
  if (lightFolders.has(key)) {
    used.add(`folder_type_light_${key}.svg`);
    used.add(`folder_type_light_${key}_opened.svg`);
  }
}
const usedList = [...used].sort().filter((name) => {
  if (has(name)) return true;
  console.log(`missing icon file: ${name}`);
  return false;
});

const outDir = join(root, "mods/vscode/fileicons");
const svgDir = join(outDir, "svg");
rmSync(svgDir, { recursive: true, force: true });
mkdirSync(svgDir, { recursive: true });
for (const name of usedList) copyFileSync(join(iconDir, name), join(svgDir, name));

const data = {
  names: sorted(fileNames),
  exts: sorted(fileExts),
  folders: sorted(folderNames),
  lightFiles: [...lightFiles].sort(),
  lightFolders: [...lightFolders].sort(),
};
writeFileSync(join(outDir, "icons.js"),
  "// Generated by tools/build-file-icons.mjs from vscode-icons (MIT). Do not edit.\n" +
  `export const ICON_MAPS = ${JSON.stringify(data)};\n`);

mkdirSync(join(root, "licenses"), { recursive: true });
copyFileSync(join(source, "LICENSE"), join(root, "licenses/vscode-icons.txt"));

let bytes = 0;
for (const name of usedList) bytes += statSync(join(svgDir, name)).size;
console.log(`file names: ${Object.keys(data.names).length}, file extensions: ${Object.keys(data.exts).length}, folders: ${Object.keys(data.folders).length}`);
console.log(`icons: ${usedList.length} (${(bytes / 1048576).toFixed(2)} MB), icons.js: ${(statSync(join(outDir, "icons.js")).size / 1024).toFixed(0)} KB`);
if (missing.length) console.log(`skipped entries without an icon: ${missing.length} (${missing.slice(0, 8).join(", ")}${missing.length > 8 ? ", …" : ""})`);
