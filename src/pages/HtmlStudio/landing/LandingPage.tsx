import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { covers, head } from "./assets";
import { safeUrl, type Block, type Landing } from "./model";

const frameShell = '<!doctype html><html lang="ru"><head>' + head + '</head><body></body></html>';

function Section({ block }: { block: Block }) {
  switch (block.kind) {
    case "cover": return <section className="hero" style={{ backgroundImage: `linear-gradient(90deg,rgba(13,18,32,.85),rgba(17,21,34,.5) 55%,rgba(17,21,34,.12)),url(${covers[block.cover]})` }}>
      <div className="wrap"><h1>{block.title}</h1>{block.body && <p>{block.body}</p>}</div>
    </section>;
    case "text": return <section className="wrap section"><h2>{block.title}</h2><p>{block.body}</p></section>;
    case "cards": return <section className="wrap section"><h2>{block.title}</h2><div className="cards">
      {block.items.map((item, index) => <article key={index}><h3>{item.title}</h3><p>{item.body}</p></article>)}
    </div></section>;
    case "image": return <figure className="wrap section">{safeUrl(block.url) && <img src={safeUrl(block.url)} alt={block.caption} loading="lazy" />}
      {block.caption && <figcaption>{block.caption}</figcaption>}</figure>;
    case "button": return <div className="wrap section"><a className="action" href={safeUrl(block.url) || undefined} target="_blank" rel="noopener noreferrer">{block.title}</a></div>;
  }
}

export function PageContent({ doc }: { doc: Landing }) {
  return <main style={{ "--accent": doc.accent } as CSSProperties}>{doc.blocks.map((block, i) => <Section key={i} block={block} />)}</main>;
}

export function LandingFrame({ doc, preview = false, selected }: { doc: Landing; preview?: boolean; selected?: number }) {
  const [body, setBody] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!body || selected === undefined) return;
    const target = body.querySelector("main")?.children[selected];
    const win = body.ownerDocument.defaultView;
    if (target && win) win.scrollTo(0, win.scrollY + target.getBoundingClientRect().top);
  }, [body, selected]);
  const title = preview ? "Предпросмотр лендинга" : doc.name;
  return <iframe title={title} srcDoc={frameShell} className={preview ? "lb-preview-frame" : "lb-public-frame"}
    onLoad={e => setBody(e.currentTarget.contentDocument?.body ?? null)}>
    {body && createPortal(<div onClick={preview ? e => e.preventDefault() : undefined}><PageContent doc={doc} /></div>, body)}
  </iframe>;
}
