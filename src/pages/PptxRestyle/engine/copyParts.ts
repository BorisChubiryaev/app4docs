import { Pkg, baseOf, dirOf, type Rel } from "./pkg";
import { parseXml, serializeXml } from "./xml";

export class Copier {
  readonly mapped = new Map<string, string>();
  constructor(
    private src: Pkg,
    private dst: Pkg,
    private tag = "",
    private onChart?: (part: string, doc: Document) => void,
  ) {}

  /** Скопировать часть со всеми её связями; вернуть новый путь. */
  async copy(part: string): Promise<string> {
    const hit = this.mapped.get(part);
    if (hit) return hit;
    const dir = dirOf(part);
    const base = baseOf(part);
    const dot = base.lastIndexOf(".");
    const stem = (dot > 0 ? base.slice(0, dot) : base).replace(/\d+$/, "");
    const ext = dot > 0 ? base.slice(dot + 1) : "bin";
    const name = this.dst.freeName(dir, this.tag ? `${stem}${this.tag}_` : stem, ext);
    this.mapped.set(part, name);
    const ct = this.src.contentType(part);
    const isXml = /\.(xml|rels)$/i.test(part);
    if (isXml) {
      const doc = parseXml(serializeXml(await this.src.xml(part)));
      if (ct?.includes("drawingml.chart+xml")) this.onChart?.(name, doc);
      this.dst.setXml(name, doc);
    } else this.dst.setBytes(name, await this.src.bytes(part));
    if (ct) {
      const srcDefault = this.src.hasDefault(ext) && !isXml;
      if (srcDefault && (!this.dst.hasDefault(ext) || this.dst.contentType(name) === ct)) this.dst.addDefault(ext, ct);
      else this.dst.setOverride(name, ct);
    }
    const rels = await this.src.rels(part);
    if (rels.length) {
      const out: Rel[] = [];
      for (const r of rels) {
        if (r.external) out.push(r);
        else if (this.src.has(r.abs)) out.push({ ...r, abs: await this.copy(r.abs) });
      }
      this.dst.setRels(name, out);
    }
    return name;
  }
}
