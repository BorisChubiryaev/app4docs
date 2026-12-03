export const coverNames = { museum: "Архитектура", forest: "Туман в горах", amber: "Янтарное стекло" };
export type Cover = keyof typeof coverNames;
export const blockNames = { cover: "Обложка", text: "Текст", cards: "Карточки", image: "Изображение", button: "Кнопка" };
export type Kind = keyof typeof blockNames;
export type Block =
  | { kind: "cover"; title: string; body: string; cover: Cover }
  | { kind: "text"; title: string; body: string }
  | { kind: "cards"; title: string; items: { title: string; body: string }[] }
  | { kind: "image"; url: string; caption: string }
  | { kind: "button"; title: string; url: string };
export type Landing = { version: 1; name: string; accent: string; blocks: Block[] };
export const maxBlocks = 40;
export const maxCards = 8;
export const draftKey = "convertix.landing.draft.v1";

export function newBlock(kind: Kind): Block {
  switch (kind) {
    case "cover": return { kind, title: "День открытых идей", body: "Встреча для тех, кто хочет поделиться опытом и найти единомышленников.", cover: "museum" };
    case "text": return { kind, title: "О встрече", body: "Соберёмся, чтобы обсудить идеи и выбрать, что попробовать вместе." };
    case "cards": return { kind, title: "Программа", items: [
      { title: "Короткие выступления", body: "Команды поделятся находками из своих проектов." },
      { title: "Открытая дискуссия", body: "Обсудим вопросы и обменяемся опытом." },
    ] };
    case "image": return { kind, url: "", caption: "" };
    case "button": return { kind, title: "Записаться на встречу", url: "" };
  }
}

export function initialLanding(): Landing {
  return { version: 1, name: "День открытых идей", accent: "#51468c", blocks: [newBlock("cover"), newBlock("cards")] };
}

export function safeUrl(value: string) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}

const record = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const string = (v: unknown, limit: number) => typeof v === "string" && v.length <= limit;

function validBlock(v: unknown): boolean {
  if (!record(v)) return false;
  switch (v.kind) {
    case "cover": return string(v.title, 160) && string(v.body, 4000) && typeof v.cover === "string" && Object.hasOwn(coverNames, v.cover);
    case "text": return string(v.title, 160) && string(v.body, 4000);
    case "cards": return string(v.title, 160) && Array.isArray(v.items) && v.items.length > 0 && v.items.length <= maxCards &&
      v.items.every(item => record(item) && string(item.title, 160) && string(item.body, 4000));
    case "image": return string(v.url, 2048) && string(v.caption, 160);
    case "button": return string(v.url, 2048) && string(v.title, 160);
    default: return false;
  }
}

export function isLanding(v: unknown): v is Landing {
  return record(v) && v.version === 1 && string(v.name, 160) && typeof v.accent === "string" &&
    /^#[a-fA-F0-9]{6}$/.test(v.accent) && Array.isArray(v.blocks) && v.blocks.length <= maxBlocks && v.blocks.every(validBlock);
}

export function publishingIssue(doc: Landing) {
  if (!doc.name.trim()) return "Укажите название страницы.";
  if (!doc.blocks.length) return "Добавьте хотя бы один блок.";
  for (const [i, block] of doc.blocks.entries()) {
    if ((block.kind === "image" || block.kind === "button") && !safeUrl(block.url))
      return `Блок ${i + 1} «${blockNames[block.kind]}» — укажите полный адрес http или https.`;
    if ("title" in block && !block.title.trim()) return `Блок ${i + 1} — заполните заголовок или подпись кнопки.`;
  }
  return "";
}

export function loadDraft(): Landing {
  try {
    const draft: unknown = JSON.parse(localStorage.getItem(draftKey) || "null");
    if (isLanding(draft)) return draft;
  } catch { /* Хранилище браузера может быть недоступно. */ }
  return initialLanding();
}
