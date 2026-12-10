import { games, ID_RE } from "../lib/shared.mjs";

// Serves an uploaded game's HTML, only inside the hub's sandboxed player.
export default async (req, context) => {
  const id = context.params?.id || "";
  if (!ID_RE.test(id)) return new Response("Not found", { status: 404 });

  // Opened directly in a tab? Send people to the hub's player page instead.
  const dest = req.headers.get("sec-fetch-dest");
  if (dest && dest !== "iframe" && dest !== "frame") {
    return Response.redirect(new URL(`/play.html?u=${encodeURIComponent(id)}`, req.url), 302);
  }

  const html = await games().get(id, { type: "text" });
  if (html === null) return new Response("Game not found", { status: 404 });

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      // Even if loaded some other way, the page stays sandboxed: no access to the hub's origin.
      "content-security-policy": "sandbox allow-scripts allow-pointer-lock allow-forms; frame-ancestors 'self'",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "cache-control": "public, max-age=60",
    },
  });
};

export const config = { path: "/api/play/:id", method: "GET" };
