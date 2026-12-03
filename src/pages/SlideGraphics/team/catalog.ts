export type TeamTemplate = {
  title: string; description: string; category: string; filename: string;
  pptx?: string; pdf?: string; cover?: string; mirror?: string[];
};

export function parseCatalog(raw: unknown): TeamTemplate[] {
  const validLink = (v: unknown) => typeof v === "string" && /^https?:\/\//i.test(v);
  if (!raw || typeof raw !== "object" || !("version" in raw) || raw.version !== 1 ||
      !("templates" in raw) || !Array.isArray(raw.templates) || !raw.templates.length ||
      !raw.templates.every(t => t && ["title","description","category","filename"].every(k => typeof t[k] === "string") &&
        /\.pptx$/i.test(t.filename) && validLink(t.pptx) && (!t.pdf || validLink(t.pdf)) &&
        (!t.mirror || (Array.isArray(t.mirror) && t.mirror.length > 0 && t.mirror.every((part: unknown) => typeof part === "string" && /^team-templates\/[\w-]+\.txt$/.test(part)))) &&
        (!t.cover || /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(t.cover)))) {
    throw new Error("Выберите файл каталога team-templates.json.");
  }
  return raw.templates;
}
export const example: TeamTemplate = { title: "Обзор продукта", description: "Редактируемые слайды с текстом и диаграммами", category: "Пример", filename: "Обзор продукта.pptx" };
export function assetUrl(path: string) { return new URL(path, location.href.split("#")[0]).href; }
export async function fetchTemplate(item: TeamTemplate, signal: AbortSignal) {
  if (item.mirror) {
    const parts: ArrayBuffer[] = [];
    for (const path of item.mirror) {
      const response = await fetch(assetUrl(path), { signal });
      if (!response.ok) throw new Error();
      const bytes = Uint8Array.from(atob(await response.text()), c => c.charCodeAt(0));
      parts.push(bytes.buffer);
    }
    return new File(parts, item.filename);
  }
  const url = item === example ? (await import("../assets/product-review.pptx?url&inline")).default : item.pptx;
  if (!url) throw new Error("Выберите локальный файл шаблона.");
  const response = await fetch(url, { signal, credentials: item === example ? "same-origin" : "include" });
  if (!response.ok) throw new Error();
  return new File([await response.blob()], item.filename);
}
