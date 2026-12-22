import { HttpError } from "./shared";
import type { TripPlaceCategory } from "./trips";

export interface ImportedPlace {
  name: string;
  notes: string;
  address: string;
  latitude: number;
  longitude: number;
}

const GOOGLE_MAPS_HOST = /^(www\.|maps\.)?google\.com(\.br)?$/;

// Listas salvas não têm API oficial: este endpoint é o que o próprio site do Maps usa e pode mudar sem aviso.
// shortcut: uma única página de 500 lugares, paginar se alguma lista passar disso.
const listEndpoint = (listId: string) =>
  `https://www.google.com/maps/preview/entitylist/getlist?authuser=0&hl=pt-BR&gl=br&pb=!1m4!1s${listId}!2e1!3m1!1e1!2e2!3e2!4i500`;

export function googleMapsListId(url: URL): string | null {
  if (url.protocol !== "https:" || !GOOGLE_MAPS_HOST.test(url.hostname) || !url.pathname.startsWith("/maps")) return null;
  return url.href.match(/(?:!11m\d+!2s|\/placelists\/list\/)([\w-]+)/)?.[1] || null;
}

export async function fetchGoogleMapsList(value: unknown): Promise<ImportedPlace[]> {
  let url = parseUrl(value);
  if (url?.protocol === "https:" && url.hostname === "maps.app.goo.gl") {
    const redirect = await fetch(url.href, { redirect: "manual" });
    url = parseUrl(redirect.headers.get("Location"));
  }
  const listId = url && googleMapsListId(url);
  if (!listId) throw new HttpError(400, "invalid_import_url");

  const response = await fetch(listEndpoint(listId));
  if (!response.ok) throw new HttpError(502, "import_list_unavailable");
  return parseGoogleMapsList(await response.text());
}

export function parseGoogleMapsList(body: string): ImportedPlace[] {
  let entries: unknown;
  try {
    // A resposta começa com o prefixo )]}' antes do JSON.
    entries = JSON.parse(body.slice(body.indexOf("\n") + 1))[0][8];
  } catch {
    entries = null;
  }
  if (!Array.isArray(entries)) throw new HttpError(502, "import_list_unavailable");

  return entries.flatMap((entry) => {
    const name = String(entry?.[2] || "").trim();
    const latitude = entry?.[1]?.[5]?.[2];
    const longitude = entry?.[1]?.[5]?.[3];
    if (!name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
    if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return [];
    return [{ name, notes: String(entry[3] || ""), address: String(entry[1][4] || ""), latitude, longitude }];
  });
}

const CATEGORY_PATTERNS: Array<[TripPlaceCategory, RegExp]> = [
  ["culture", /\b(temple|templo|shrine|santuario|jinja|taisha|museum|museu|castle|castelo)\b|-(ji|dera)\b/],
  ["nature", /\b(park|parque|garden|jardim|beach|praia|cape|mount|monte|lake|lago)\b/],
  ["food", /\b(ramen|sushi|cafe|coffee|restaurant|restaurante|izakaya|espresso|bakery|padaria|sorvete)\b/],
  ["nightlife", /\b(bar|club|pub)\b/],
  ["shopping", /\b(store|shop|mall|market|mercado|shopping|loja)\b/]
];

export function guessPlaceCategory(name: string, notes: string): TripPlaceCategory {
  for (const text of [notes, name]) {
    const plain = text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    const match = CATEGORY_PATTERNS.find(([, pattern]) => pattern.test(plain));
    if (match) return match[0];
  }
  return "other";
}

function parseUrl(value: unknown): URL | null {
  try {
    return new URL(String(value).trim());
  } catch {
    return null;
  }
}
