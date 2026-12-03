import { covers } from "./assets";
import { coverNames, maxCards, safeUrl, type Block, type Cover } from "./model";

function Field({ label, value, onChange, multiline = false, url = false }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean; url?: boolean;
}) {
  return <label className="lb-field">{label}
    {multiline ? <textarea value={value} rows={3} maxLength={4000} onChange={e => onChange(e.target.value)} />
      : <input type={url ? "url" : "text"} value={value} maxLength={url ? 2048 : 160} placeholder={url ? "https://…" : undefined}
          onChange={e => onChange(e.target.value)} />}
    {url && value && !safeUrl(value) && <small>Введите полный адрес, начинающийся с http или https.</small>}
  </label>;
}

export default function BlockFields({ block, update }: { block: Block; update: (b: Block) => void }) {
  return <div className="lb-fields">
    {block.kind === "cover" && <fieldset className="lb-cover-options"><legend>Обложка из библиотеки</legend>
      {(Object.keys(covers) as Cover[]).map(id => <button key={id} type="button" aria-pressed={block.cover === id}
        onClick={() => update({ ...block, cover: id })}><img src={covers[id]} alt="" /><span>{coverNames[id]}</span></button>)}
    </fieldset>}
    {"title" in block && <Field label={block.kind === "button" ? "Подпись кнопки" : "Заголовок"} value={block.title} onChange={title => update({ ...block, title })} />}
    {"body" in block && <Field label="Текст" value={block.body} multiline onChange={body => update({ ...block, body })} />}
    {"url" in block && <Field label={block.kind === "image" ? "Адрес изображения" : "Адрес перехода"} value={block.url} url onChange={url => update({ ...block, url })} />}
    {block.kind === "image" && <><small>Изображение должно открываться в сети получателя.</small>
      <Field label="Подпись изображения" value={block.caption} onChange={caption => update({ ...block, caption })} /></>}
    {block.kind === "cards" && <>
      {block.items.map((item, index) => {
        const change = (patch: Partial<typeof item>) => update({ ...block, items: block.items.map((old, i) => i === index ? { ...old, ...patch } : old) });
        return <fieldset key={index} className="lb-card-fields"><legend>Карточка {index + 1}</legend>
          <Field label="Название карточки" value={item.title} onChange={title => change({ title })} />
          <Field label="Описание карточки" value={item.body} onChange={body => change({ body })} multiline />
          <button className="hs-link" disabled={block.items.length === 1} onClick={() => update({ ...block, items: block.items.filter((_, i) => i !== index) })}>Удалить карточку</button>
        </fieldset>;
      })}
      <button className="hs-btn" disabled={block.items.length >= maxCards}
        onClick={() => update({ ...block, items: [...block.items, { title: "Новая карточка", body: "" }] })}>Добавить карточку</button>
    </>}
  </div>;
}
