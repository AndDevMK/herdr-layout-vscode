// The mod's texts are English. tr("Delete “{0}”?", name) fills {0}, {1}… with the values.
export function tr(text, ...values) {
  return values.length ? text.replace(/\{(\d)\}/g, (_, i) => values[i]) : text;
}
