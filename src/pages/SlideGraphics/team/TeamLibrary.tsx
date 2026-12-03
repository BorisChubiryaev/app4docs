import { useEffect, useRef, useState } from "react";
import { openPresentation, PresentationError, type Presentation } from "../core/presentation";
import SlideSurface from "../presentation/SlideSurface";
import exampleCover from "../assets/product-review.png?inline";
import { assetUrl, example, fetchTemplate, parseCatalog, type TeamTemplate } from "./catalog";
import { insertSlides } from "./insertSlides";
import "./team.css";

const key = "convertix.team-templates.v1";
const normalize = (s: string) => s.normalize("NFC").toLocaleLowerCase("ru").replaceAll("ё", "е");
function localCatalog() {
  try { return parseCatalog(JSON.parse(localStorage.getItem(key) || "null")); } catch { return []; }
}

type Props = { target: Presentation | null; dirty: boolean; onBack: () => void;
  onOpen: (d: Presentation) => void; onInsert: (d: Presentation, first: number) => void };

export default function TeamLibrary({ target, dirty, onBack, onOpen, onInsert }: Props) {
  const [entries, setEntries] = useState(localCatalog);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [item, setItem] = useState<TeamTemplate | null>(null);
  const [source, setSource] = useState<Presentation | null>(null);
  const [recipient, setRecipient] = useState(target);
  const [after, setAfter] = useState(target?.slides.length ?? 0);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const catalogRequest = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    catalogRequest.current = controller;
    fetch(assetUrl("team-templates.json"), { signal: controller.signal }).then(async r => {
      if (!r.ok || r.headers.get("content-type")?.includes("text/html")) return;
      const list = parseCatalog(await r.json());
      if (!controller.signal.aborted) setEntries(list);
    }).catch(() => { /* An installation can also use a local catalog. */ });
    return () => { controller.abort(); request.current?.abort(); };
  }, []);

  async function importCatalog(file: File) {
    catalogRequest.current?.abort();
    try {
      const data: unknown = JSON.parse(await file.text());
      const list = parseCatalog(data);
      setEntries(list); setCategory(""); setQuery(""); setError("");
      try { localStorage.setItem(key, JSON.stringify(data)); } catch { /* Still usable for this session. */ }
    } catch { setError("Не удалось прочитать каталог. Выберите team-templates.json."); }
  }

  async function load(entry: TeamTemplate, file?: File) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setItem(entry); setSource(null); setSelected([]); setError(""); setBusy("Открываем слайды…");
    try {
      const deck = await openPresentation(file ?? await fetchTemplate(entry, controller.signal));
      if (!controller.signal.aborted) { setSource(deck); setSelected([0]); setPage(0); }
    } catch (e) {
      if (!controller.signal.aborted) setError(file ? (e instanceof PresentationError ? e.message : "Не удалось прочитать PPTX.") :
        "Не удалось загрузить файл из сети. Скачайте оригинал и выберите его с компьютера.");
    } finally { if (!controller.signal.aborted) setBusy(""); }
  }
  function closeItem() {
    request.current?.abort(); setItem(null); setSource(null); setError(""); setBusy("");
  }
  async function destination(file: File) {
    setError(""); setBusy("Читаем презентацию…");
    try { const deck = await openPresentation(file); setRecipient(deck); setAfter(deck.slides.length); }
    catch { setError("Не удалось открыть презентацию для вставки."); }
    finally { setBusy(""); }
  }
  async function insert() {
    if (!recipient || !source || !selected.length) return;
    setBusy("Переносим слайды…"); setError("");
    try { onInsert(await insertSlides(recipient, source, selected, after), after); }
    catch (e) { setError(e instanceof Error ? e.message : "Не удалось перенести слайды."); }
    finally { setBusy(""); }
  }
  const visible = [...entries, example].filter(e => (!category || e.category === category) &&
    normalize(e.title + " " + e.description + " " + e.category).includes(normalize(query.trim())));
  const localPicker = (label: string, handler: (f: File) => void, accept = ".pptx", disabled = false) =>
    <label className="btn-secondary team-upload">{label}<input type="file" accept={accept} aria-label={label} disabled={disabled}
      onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) handler(f); }} /></label>;

  return <section className="sg-studio team-library" aria-label="Шаблоны команды">
    <button className="pw-link" disabled={!!busy && !!source} onClick={item ? closeItem : onBack}>← {item ? "К шаблонам команды" : "К графике для слайдов"}</button>
    <h2>{item?.title || "Шаблоны команды"}</h2>
    {!item ? <>
      <div className="ds-panel team-tools"><input type="search" className="ds-input" aria-label="Поиск шаблонов" placeholder="Название или стиль" value={query} onChange={e => setQuery(e.target.value)} />
        <select className="ds-select" aria-label="Раздел каталога" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">Все разделы</option>{[...new Set([...entries, example].map(e => e.category))].map(c => <option key={c}>{c}</option>)}</select>
        {localPicker("Подключить каталог", importCatalog, ".json")}
        {localPicker("Открыть свой шаблон", f => void load({ title: f.name, filename: f.name, description: "", category: "" }, f))}
      </div>
      {!entries.length && <p>Подключите team-templates.json для доступа к подборке команды или откройте свой PPTX.</p>}
      <p role="status">Найдено: {visible.length}</p>
      <div className="team-grid">{visible.map(e => <button key={e.pptx ?? e.filename} className="ds-card team-card" onClick={() => void load(e)}>
        {(e.cover || e === example) && <img src={e.cover || exampleCover} alt="" loading="lazy" />}
        <small>{e.category}</small><strong>{e.title}</strong><span>{e.description}</span>
      </button>)}</div>
    </> : <>
      <div className="team-tools">
        {item.pptx && <a className="btn-secondary" href={item.pptx} target="_blank" rel="noreferrer">Скачать оригинал</a>}
        {item.pdf && <a className="btn-secondary" href={item.pdf} target="_blank" rel="noreferrer">Предпросмотр PDF</a>}
        {localPicker("Выбрать PPTX шаблона", f => void load(item, f), ".pptx", !!busy && !!source)}
      </div>
      {source && <>
        <div className="team-tools"><h3>Слайды шаблона</h3><span>{source.file.name}</span>
          <button className="btn-secondary" disabled={!!busy} onClick={() => { if (!dirty || confirm("Открыть шаблон вместо презентации с несохранёнными правками?")) onOpen(source); }}>Начать с этого шаблона</button></div>
        <details className="team-reader ds-panel"><summary>Рассмотреть слайд</summary>
          <div className="team-tools"><button className="pw-secondary" disabled={page === 0} onClick={() => setPage(n => n - 1)}>← Назад</button>
            <span>Слайд {page + 1} из {source.slides.length}</span>
            <button className="pw-secondary" disabled={page === source.slides.length - 1} onClick={() => setPage(n => n + 1)}>Вперёд →</button></div>
          <div className="team-slide-art" style={{ aspectRatio: source.model.width / source.model.height }}><SlideSurface deck={source} slide={source.slides[page]} edits={[]} thumbnail /></div>
        </details>
        <div className="team-grid">{source.slides.map((s, i) => <button key={s.part} className="team-slide" aria-pressed={selected.includes(i)}
          disabled={!!busy} onClick={() => { setPage(i); setSelected(v => v.includes(i) ? v.filter(n => n !== i) : [...v, i]); }}>
          <span className="team-slide-art" style={{ aspectRatio: source.model.width / source.model.height }}><SlideSurface deck={source} slide={s} edits={[]} thumbnail /></span>
          <strong>{selected.includes(i) ? "✓ " : ""}Слайд {i + 1}</strong><span>{s.title}</span>
        </button>)}</div>
        <div className="ds-panel team-tools"><h3>Добавить в презентацию</h3>
          {!target && localPicker(recipient ? "Заменить презентацию" : "Выбрать презентацию", destination, ".pptx", !!busy)}
          {recipient && <><span>{recipient.file.name}</span><select className="ds-select" aria-label="Место вставки" value={after} disabled={!!busy} onChange={e => setAfter(Number(e.target.value))}>
            <option value={0}>В начало</option>{recipient.slides.map((s, i) => <option key={s.part} value={i+1}>После слайда {i+1}</option>)}</select>
            <button className="btn-primary" disabled={!!busy || !selected.length} onClick={insert}>Вставить слайды ({selected.length})</button></>}
        </div>
      </>}
    </>}
    {busy && <p role="status">{busy}</p>}{error && <p role="alert" className="pw-error">{error}</p>}
  </section>;
}
