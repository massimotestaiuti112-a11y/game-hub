// Shared helpers for loading game manifests.
// Every game lives in games/<id>/ with a game.json manifest.
// games/index.json lists the ids that show up in the hub.

export const ID_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

export async function loadIndex() {
  const res = await fetch("games/index.json", { cache: "no-cache" });
  if (!res.ok) throw new Error("Could not load games/index.json");
  const list = await res.json();
  if (!Array.isArray(list)) throw new Error("games/index.json must be a list of game folder names");
  return list.filter((id) => typeof id === "string" && ID_RE.test(id));
}

export async function loadGame(id) {
  if (!ID_RE.test(id)) throw new Error("Unknown game");
  const res = await fetch(`games/${id}/game.json`, { cache: "no-cache" });
  if (!res.ok) throw new Error(`Could not load games/${id}/game.json`);
  const m = await res.json();
  return normalize(id, m);
}

// Only allow plain relative file paths inside the game's folder.
export function safePath(p) {
  if (typeof p !== "string" || !p) return null;
  if (p.includes("..") || p.startsWith("/") || p.includes("\\") || /^[a-z][a-z0-9+.-]*:/i.test(p)) return null;
  return p;
}

function str(v, max) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function normalize(id, m) {
  const entry = safePath(m.entry || "index.html");
  if (!entry) throw new Error(`games/${id}: "entry" must be a file inside the game folder`);
  const thumb = safePath(m.thumbnail || "");
  const aspect = typeof m.aspect === "string" && /^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/.test(m.aspect) ? m.aspect : "16 / 10";
  return {
    id,
    title: str(m.title, 60) || id,
    author: str(m.author, 40) || "Anonymous",
    description: str(m.description, 280),
    controls: str(m.controls, 160),
    tags: Array.isArray(m.tags) ? m.tags.map((t) => str(t, 20).toLowerCase()).filter(Boolean).slice(0, 5) : [],
    entry,
    thumbnail: thumb ? `games/${id}/${thumb}` : null,
    url: `games/${id}/${entry}`,
    aspect,
  };
}

// A colorful placeholder for games without a thumbnail.
export function fallbackColor(text) {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `linear-gradient(135deg, hsl(${h} 70% 55%), hsl(${(h + 50) % 360} 70% 45%))`;
}
