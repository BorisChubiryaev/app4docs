import { gzipSync, gunzipSync, strFromU8, strToU8 } from "fflate";
import { isLanding, publishingIssue, type Landing } from "./model";

export const sites = {
  Sigma: "https://qlik.sigma.sbrf.ru/qs_b2c_data/scim_sigma/extensions/excelapp/index.html",
  Alpha: "https://qlik.ca.sbrf.ru/qs_b2c_data/scim_alpha/extensions/excelapp/index.html",
};
export type Network = keyof typeof sites;
export const currentNetwork = (): Network => location.hostname === new URL(sites.Alpha).hostname ? "Alpha" : "Sigma";
const maxPayload = 8000;
const maxBytes = 128 * 1024;
const tooLarge = "Страница слишком велика для ссылки. Сократите текст или скачайте HTML.";

export function encodeLanding(doc: Landing): string {
  const bytes = strToU8(JSON.stringify(doc));
  if (bytes.length > maxBytes) throw new Error(tooLarge);
  const zipped = gzipSync(bytes, { mtime: 0 });
  if (Math.ceil(zipped.length * 4 / 3) > maxPayload) throw new Error(tooLarge);
  return btoa(String.fromCharCode(...zipped)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function decodeLanding(payload: string): Landing {
  if (!payload || payload.length > maxPayload || !/^[a-zA-Z0-9_-]+$/.test(payload)) throw new Error();
  const packed = Uint8Array.from(atob(payload.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
  const size = new DataView(packed.buffer).getUint32(packed.length - 4, true);
  if (!size || size > maxBytes) throw new Error();
  const bytes = gunzipSync(packed, { out: new Uint8Array(size + 1) });
  if (bytes.length !== size) throw new Error();
  const doc: unknown = JSON.parse(strFromU8(bytes));
  if (!isLanding(doc) || publishingIssue(doc)) throw new Error();
  return doc;
}

export function shareUrl(network: Network, payload: string) {
  return `${sites[network]}#/landing/${payload}`;
}
