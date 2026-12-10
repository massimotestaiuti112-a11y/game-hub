// Where games come from:
//  1. Built-in games: folders in games/<id>/ listed in games/index.json.
//  2. Dropped games: single HTML files friends upload, stored by the hub's
//     small backend (/api/...). On a host without the backend (like GitHub
//     Pages) only the built-in games show and drops can be played locally.

export const ID_RE = /^[a-z0-9][a-z0-9-]{0,60}$/;

export function safePath(p) {
  if (typeof p !== "string" || !p) return null;
  if (p.includes("..") || p.startsWith("/") || p.includes("\\") || /^[a-z][a-z0-9+.-]*:/i.test(p)) return null;
  return p;
}

const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const ASPECT_RE = /^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/;

function normalizeFolder(id, m) {
  const entry = safePath(m.entry || "index.html");
  if (!entry) throw new Error(`games/${id}: "entry" must be a file inside the game folder`);
  const thumb = safePath(m.thumbnail || "");
  return {
    id,
    kind: "folder",
    title: str(m.title, 60) || id,
    author: str(m.author, 40) || "Anonymous",
    description: str(m.description, 280),
    controls: str(m.controls, 160),
    tags: Array.isArray(m.tags) ? m.tags.map((t) => str(t, 20).toLowerCase()).filter(Boolean).slice(0, 5) : [],
    thumbnail: thumb ? `games/${id}/${thumb}` : null,
    url: `games/${id}/${entry}`,
    aspect: typeof m.aspect === "string" && ASPECT_RE.test(m.aspect) ? m.aspect : "16 / 10",
    createdAt: null,
  };
}

function normalizeUpload(m) {
  return {
    id: m.id,
    kind: "upload",
    title: str(m.title, 60) || "Untitled",
    author: str(m.author, 40) || "Anonymous",
    description: str(m.description, 280),
    controls: str(m.controls, 160),
    tags: Array.isArray(m.tags) ? m.tags.map((t) => str(t, 20).toLowerCase()).filter(Boolean).slice(0, 5) : [],
    thumbnail: null,
    url: `/api/play/${encodeURIComponent(m.id)}`,
    aspect: typeof m.aspect === "string" && ASPECT_RE.test(m.aspect) ? m.aspect : "16 / 10",
    createdAt: m.createdAt || null,
  };
}

export async function loadFolderGames() {
  const res = await fetch("games/index.json", { cache: "no-cache" });
  if (!res.ok) throw new Error("Could not load games/index.json");
  const ids = (await res.json()).filter((id) => typeof id === "string" && ID_RE.test(id));
  const results = await Promise.allSettled(ids.map(loadFolderGame));
  results.filter((r) => r.status === "rejected").forEach((r) => console.warn(r.reason));
  return results.filter((r) => r.status === "fulfilled").map((r) => r.value);
}

export async function loadFolderGame(id) {
  if (!ID_RE.test(id)) throw new Error("Unknown game");
  const res = await fetch(`games/${id}/game.json`, { cache: "no-cache" });
  if (!res.ok) throw new Error(`Could not load games/${id}/game.json`);
  return normalizeFolder(id, await res.json());
}

// ---- Backend (only on hosts that run the hub's functions) ----

let configPromise;
export function serverConfig() {
  configPromise ??= fetch("/api/config", { cache: "no-store" })
    .then((r) => (r.ok && (r.headers.get("content-type") || "").includes("json") ? r.json() : null))
    .catch(() => null);
  return configPromise;
}

export async function loadUploads() {
  const cfg = await serverConfig();
  if (!cfg) return [];
  const res = await fetch("/api/games", { cache: "no-store" });
  if (!res.ok) return [];
  const list = await res.json();
  return Array.isArray(list) ? list.filter((g) => g && ID_RE.test(g.id)).map(normalizeUpload) : [];
}

export async function loadUpload(id) {
  if (!ID_RE.test(id)) throw new Error("Unknown game");
  const res = await fetch(`/api/games/${encodeURIComponent(id)}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Game not found");
  return normalizeUpload(await res.json());
}

export async function publish({ file, title, author, description, controls, aspect, passcode }) {
  const form = new FormData();
  form.append("file", file);
  form.append("title", title);
  form.append("author", author);
  form.append("description", description || "");
  form.append("controls", controls || "");
  form.append("aspect", aspect || "");
  const res = await fetch("/api/games", { method: "POST", body: form, headers: { "x-hub-passcode": passcode || "" } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Upload failed, try again.");
  return data;
}

export async function removeUpload(id, passcode) {
  const res = await fetch(`/api/games/${encodeURIComponent(id)}`, { method: "DELETE", headers: { "x-hub-passcode": passcode || "" } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Could not remove the game.");
}

// Everything, newest uploads first, then the built-in games.
export async function loadAll() {
  const [folders, uploads] = await Promise.all([loadFolderGames().catch((e) => (console.warn(e), [])), loadUploads().catch(() => [])]);
  uploads.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return [...uploads, ...folders];
}
