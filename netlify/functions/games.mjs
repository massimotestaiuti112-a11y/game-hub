import { games, json, passcodeOk, clean, MAX_BYTES, ID_RE } from "../lib/shared.mjs";
import { randomBytes } from "node:crypto";

const ASPECT_RE = /^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/;

function slug(title) {
  const base = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "game";
  return `${base}-${randomBytes(3).toString("hex")}`;
}

async function list() {
  const store = games();
  const { blobs } = await store.list();
  const items = await Promise.all(
    blobs.map(async ({ key }) => {
      const m = await store.getMetadata(key);
      return m ? { id: key, ...m.metadata } : null;
    })
  );
  return items.filter(Boolean).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

async function create(req) {
  if (!passcodeOk(req)) return json({ error: "That passcode isn't right. Ask the hub's owner for it." }, 401);

  let form;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "Send the game as a form upload." }, 400);
  }
  const file = form.get("file");
  if (!file || typeof file === "string") return json({ error: "No file was attached." }, 400);
  if (file.size > MAX_BYTES) return json({ error: "The file is bigger than 4 MB." }, 413);
  if (!/\.html?$/i.test(file.name || "") && !/html/.test(file.type || "")) return json({ error: "Only .html files can be added here." }, 415);

  const html = await file.text();
  if (!/<[a-z!]/i.test(html)) return json({ error: "That file doesn't look like an HTML game." }, 415);

  const title = clean(form.get("title"), 60);
  const author = clean(form.get("author"), 40);
  if (!title || !author) return json({ error: "Add a game name and your name." }, 400);
  const aspect = clean(form.get("aspect"), 12);

  const meta = {
    title,
    author,
    description: clean(form.get("description"), 280),
    controls: clean(form.get("controls"), 160),
    aspect: ASPECT_RE.test(aspect) ? aspect : "16 / 10",
    size: html.length,
    createdAt: new Date().toISOString(),
  };

  const store = games();
  let id = slug(title);
  for (let i = 0; i < 3; i++) {
    const { modified } = await store.set(id, html, { metadata: meta, onlyIfNew: true });
    if (modified) return json({ id, ...meta }, 201);
    id = slug(title);
  }
  return json({ error: "Couldn't save the game, try again." }, 500);
}

export default async (req, context) => {
  const id = context.params?.id;

  if (!id) {
    if (req.method === "GET") return json(await list());
    if (req.method === "POST") return create(req);
    return json({ error: "Not allowed" }, 405);
  }

  if (!ID_RE.test(id)) return json({ error: "Game not found" }, 404);
  const store = games();

  if (req.method === "GET") {
    const m = await store.getMetadata(id);
    return m ? json({ id, ...m.metadata }) : json({ error: "Game not found" }, 404);
  }

  if (req.method === "DELETE") {
    if (!passcodeOk(req)) return json({ error: "That passcode isn't right." }, 401);
    await store.delete(id);
    return json({ ok: true });
  }

  return json({ error: "Not allowed" }, 405);
};

export const config = { path: ["/api/games", "/api/games/:id"], method: ["GET", "POST", "DELETE"] };
