import { renderToStaticMarkup } from "react-dom/server";
import { head } from "./assets";
import { PageContent } from "./LandingPage";
import type { Landing } from "./model";

export function downloadLanding(doc: Landing) {
  const content = renderToStaticMarkup(<PageContent doc={doc} />);
  const title = renderToStaticMarkup(<title>{doc.name}</title>);
  const file = new Blob(['<!doctype html><html lang="ru"><head>', head, title, '</head><body>', content, '</body></html>'], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = (doc.name.replace(/[<>:"/\\|?*]/g, "-").trim() || "Лендинг") + ".html";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
