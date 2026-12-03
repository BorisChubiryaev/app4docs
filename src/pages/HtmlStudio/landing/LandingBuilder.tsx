import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PageShell from "../../../components/PageShell";
import BlockFields from "./BlockFields";
import { LandingFrame } from "./LandingPage";
import { blockNames, draftKey, loadDraft, maxBlocks, newBlock, publishingIssue, type Block, type Kind } from "./model";
import { currentNetwork, encodeLanding, shareUrl, sites, type Network } from "./share";
import "./builder.css";

export default function LandingBuilder() {
  const [doc, setDoc] = useState(loadDraft);
  const [selected, select] = useState(0);
  const [kind, setKind] = useState<Kind>("text");
  const [mobile, setMobile] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [network, setNetwork] = useState(currentNetwork);
  const [feedback, setFeedback] = useState("");
  const [saved, setSaved] = useState(true);
  const urlInput = useRef<HTMLInputElement>(null);
  const issue = publishingIssue(doc);
  const block = doc.blocks[selected];

  useEffect(() => {
    try { localStorage.setItem(draftKey, JSON.stringify(doc)); setSaved(true); }
    catch { setSaved(false); }
    setFeedback("");
  }, [doc]);

  const share = useMemo(() => {
    if (!sharing || issue) return { url: "", error: issue };
    try { return { url: shareUrl(network, encodeLanding(doc)), error: "" }; }
    catch (e) { return { url: "", error: e instanceof Error ? e.message : "Не удалось создать ссылку." }; }
  }, [doc, issue, network, sharing]);

  function updateBlock(next: Block) {
    setDoc({ ...doc, blocks: doc.blocks.map((old, i) => i === selected ? next : old) });
  }
  function move(delta: number) {
    const next = [...doc.blocks];
    const to = selected + delta;
    [next[selected], next[to]] = [next[to], next[selected]];
    setDoc({ ...doc, blocks: next });
    select(to);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(share.url);
      setFeedback("Ссылка скопирована.");
    } catch {
      urlInput.current?.focus();
      urlInput.current?.select();
      setFeedback("Ссылка выделена. Скопируйте её вручную.");
    }
  }
  async function download() {
    if (issue) { setFeedback(issue); return; }
    try {
      const { downloadLanding } = await import("./download");
      downloadLanding(doc);
      setFeedback("HTML-файл готов.");
    }
    catch { setFeedback("Не удалось скачать HTML. Попробуйте ещё раз."); }
  }

  return <PageShell title="Конструктор лендингов" width={1500}>
    <Link className="lb-back" to="/HtmlStudio">← HTML-редактор</Link>
    <div className="lb-toolbar ds-panel">
      <label className="lb-field lb-name">Название страницы<input type="text" maxLength={160} value={doc.name} onChange={e => setDoc({ ...doc, name: e.target.value })} /></label>
      <label className="lb-color">Акцент<input type="color" value={doc.accent} onChange={e => setDoc({ ...doc, accent: e.target.value })} /></label>
      <span className="lb-save">{saved ? "Черновик в этом браузере" : "Хранилище недоступно — скачайте HTML"}</span>
      <button className="btn-secondary" onClick={download}>Скачать HTML</button>
      <button className="btn-primary" aria-expanded={sharing} aria-controls="lb-share" onClick={() => { setSharing(!sharing); setFeedback(""); }}>Поделиться</button>
    </div>
    {sharing && <section id="lb-share" className="lb-share ds-panel" aria-label="Поделиться лендингом">
      <label className="lb-field">Сеть получателя<select value={network} onChange={e => { setNetwork(e.target.value as Network); setFeedback(""); }}>
        {Object.keys(sites).map(site => <option key={site}>{site}</option>)}</select></label>
      {share.url ? <><label className="lb-field lb-url">Ссылка на эту версию<input ref={urlInput} value={share.url} type="text" readOnly onFocus={e => e.target.select()} /></label>
        <button className="btn-secondary" onClick={copy}>Скопировать ссылку</button></> : <p role="alert">{share.error}</p>}
      <small>После правок отправьте новую ссылку. Предыдущая откроет прежнюю версию страницы.</small>
    </section>}
    <div className="lb-feedback" role="status">{feedback}</div>
    <div className="lb-workspace">
      <aside className="lb-inspector ds-panel">
        <h2>Блоки страницы</h2>
        <ol className="lb-outline">{doc.blocks.map((item, i) => <li key={i}><button aria-pressed={i === selected} onClick={() => select(i)}>
          <span>{i + 1}</span><strong>{blockNames[item.kind]}</strong><small>{"title" in item ? item.title : item.caption}</small>
        </button></li>)}</ol>
        <div className="lb-add"><select aria-label="Тип нового блока" value={kind} onChange={e => setKind(e.target.value as Kind)}>
          {Object.entries(blockNames).map(([v, name]) => <option key={v} value={v}>{name}</option>)}</select>
          <button className="hs-btn" disabled={doc.blocks.length >= maxBlocks} onClick={() => {
            select(doc.blocks.length); setDoc({ ...doc, blocks: [...doc.blocks, newBlock(kind)] });
          }}>Добавить блок</button></div>
        {block && <div className="lb-properties"><div className="lb-properties-bar"><h2>{blockNames[block.kind]}</h2>
          <button className="hs-icon" aria-label="Переместить выше" disabled={selected === 0} onClick={() => move(-1)}>↑</button>
          <button className="hs-icon" aria-label="Переместить ниже" disabled={selected === doc.blocks.length - 1} onClick={() => move(1)}>↓</button>
          <button className="hs-btn" onClick={() => {
            const next = doc.blocks.filter((_, i) => i !== selected);
            select(Math.max(0, Math.min(selected, next.length - 1))); setDoc({ ...doc, blocks: next });
          }}>Удалить блок</button></div>
          <BlockFields block={block} update={updateBlock} />
        </div>}
      </aside>
      <section className="lb-stage"><header><h2>Предпросмотр</h2><div className="lb-devices" role="group" aria-label="Ширина предпросмотра">
        <button aria-pressed={!mobile} onClick={() => setMobile(false)}>Компьютер</button>
        <button aria-pressed={mobile} onClick={() => setMobile(true)}>Телефон</button>
      </div></header>
      <div className={mobile ? "lb-canvas is-mobile" : "lb-canvas"}><LandingFrame doc={doc} preview selected={selected} /></div></section>
    </div>
  </PageShell>;
}
