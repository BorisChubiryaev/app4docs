import { Copier } from "../../PptxRestyle/engine/copyParts";
import { Pkg, RT, relIs } from "../../PptxRestyle/engine/pkg";
import { attrR, desc, insertOrdered, kid, kids, make, NS } from "../../PptxRestyle/engine/xml";
import { openPresentation, type Presentation } from "../core/presentation";

// Keep the target package and its slide paths stable: pending editor edits refer to these paths.
export async function insertSlides(target: Presentation, source: Presentation, indices: number[], after: number) {
  const selected = [...new Set(indices)].sort((a, b) => a - b);
  if (!selected.length || selected.some(i => !source.slides[i]) || after < 0 || after > target.slides.length) {
    throw new Error("Выберите слайды и место вставки.");
  }
  if (target.model.width !== source.model.width || target.model.height !== source.model.height) {
    throw new Error("Размеры слайдов различаются. Откройте шаблон как отдельную презентацию или приведите файлы к одному размеру в PowerPoint.");
  }
  const [dst, src] = await Promise.all([target, source].map(async d => Pkg.load(await d.file.arrayBuffer())));
  const part = "ppt/presentation.xml";
  const pres = await dst.xml(part);
  const sourcePres = await src.xml(part);
  const slideIds = kid(pres.documentElement, "sldIdLst")!;
  const masters = kid(pres.documentElement, "sldMasterIdLst")!;
  const rels = await dst.rels(part);
  const sourceRels = await src.rels(part);
  const copier = new Copier(src, dst);
  function attach(type: string, abs: string) {
    let n = rels.length + 1;
    while (rels.some(r => r.id === "rId" + n)) n++;
    const id = "rId" + n;
    rels.push({ id, abs, type, external: false, target: "" });
    return id;
  }
  const notesMaster = rels.find(r => relIs(r, RT.notesMaster));
  if (notesMaster) {
    for (const r of sourceRels.filter(r => relIs(r, RT.notesMaster))) copier.mapped.set(r.abs, notesMaster.abs);
  }
  const sourceFontList = kid(sourcePres.documentElement, "embeddedFontLst");
  if (sourceFontList) {
    let list = kid(pres.documentElement, "embeddedFontLst");
    if (!list) {
      list = make(pres, NS.p, "embeddedFontLst");
      insertOrdered(pres.documentElement, list, ["custShowLst", "photoAlbum", "custDataLst", "kinsoku", "defaultTextStyle", "modifyVerifier", "extLst"]);
    }
    for (const font of kids(sourceFontList, "embeddedFont")) {
      const face = kid(font, "font")?.getAttribute("typeface");
      if (kids(list).some(f => kid(f, "font")?.getAttribute("typeface") === face)) continue;
      const copy = pres.importNode(font, true);
      for (const el of kids(copy)) {
        const rel = sourceRels.find(r => r.id === attrR(el, "id"));
        if (rel) el.setAttributeNS(NS.r, "r:id", attach(rel.type, await copier.copy(rel.abs)));
      }
      list.appendChild(copy);
    }
    pres.documentElement.setAttribute("embedTrueTypeFonts", "1");
  }
  const srcTable = sourceRels.find(r => relIs(r, "/tableStyles"));
  if (srcTable) {
    const dstTable = rels.find(r => relIs(r, "/tableStyles"));
    if (!dstTable) attach(srcTable.type, await copier.copy(srcTable.abs));
    else {
      const styles = await dst.xml(dstTable.abs);
      const known = new Set(kids(styles.documentElement).map(el => el.getAttribute("styleId")));
      for (const style of kids((await src.xml(srcTable.abs)).documentElement)) {
        if (!known.has(style.getAttribute("styleId"))) styles.documentElement.appendChild(styles.importNode(style, true));
      }
    }
  }
  let masterId = Math.max(2147483647, ...kids(masters).map(e => Number(e.getAttribute("id"))));
  for (const r of rels.filter(r => relIs(r, RT.slideMaster))) {
    for (const el of desc(await dst.xml(r.abs), "sldLayoutId", NS.p)) masterId = Math.max(masterId, Number(el.getAttribute("id")));
  }
  let slideId = Math.max(255, ...kids(slideIds).map(e => Number(e.getAttribute("id"))));
  const anchor = kids(slideIds)[after] || null;
  const sectionList = desc(pres, "sectionLst", NS.p14)[0];
  const neighbor = kids(slideIds)[Math.max(0,after-1)]?.getAttribute("id");
  const sectionNeighbor = desc(sectionList, "sldId", NS.p14).find(e => e.getAttribute("id") === neighbor);
  const sectionAnchor = after ? sectionNeighbor?.nextSibling : sectionNeighbor;
  for (const i of selected) {
    const path = await copier.copy(source.slides[i].part);
    const el = make(pres, NS.p, "sldId", { id: ++slideId });
    el.setAttributeNS(NS.r, "r:id", attach(NS.r + RT.slide, path));
    slideIds.insertBefore(el, anchor);
    sectionNeighbor?.parentNode?.insertBefore(make(pres, NS.p14, "sldId", { id: slideId }), sectionAnchor ?? null);
  }
  const linkedSlide = source.slides.findIndex((s, i) => copier.mapped.has(s.part) && !selected.includes(i));
  if (linkedSlide !== -1) throw new Error(`В шаблоне есть переход на слайд ${linkedSlide + 1}. Выберите его для переноса вместе со связанными слайдами.`);
  for (const r of sourceRels) {
    const path = copier.mapped.get(r.abs);
    if (!path) continue;
    if (relIs(r, RT.slideMaster)) {
      const el = make(pres, NS.p, "sldMasterId", { id: ++masterId });
      el.setAttributeNS(NS.r, "r:id", attach(r.type, path));
      masters.appendChild(el);
      for (const id of desc(await dst.xml(path), "sldLayoutId", NS.p)) id.setAttribute("id", String(++masterId));
    } else if (relIs(r, RT.notesMaster) && !notesMaster) {
      const list = make(pres, NS.p, "notesMasterIdLst");
      const el = make(pres, NS.p, "notesMasterId");
      el.setAttributeNS(NS.r, "r:id", attach(r.type, path));
      list.appendChild(el);
      pres.documentElement.insertBefore(list, masters.nextSibling);
    }
  }
  if ([...copier.mapped.keys()].some(path => /\/comments\//i.test(path))) {
    throw new Error("В переносимых слайдах есть комментарии. Удалите их из копии шаблона или откройте шаблон целиком.");
  }
  dst.setRels(part, rels);
  const data = await dst.save();
  return openPresentation(new File([new Uint8Array(data)], target.file.name, { type: target.file.type }));
}
