import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";

export const MAX_BYTES = 4 * 1024 * 1024;
export const ID_RE = /^[a-z0-9][a-z0-9-]{0,60}$/;

// One store for the game files. Strong consistency so a new or removed game shows up right away.
export const games = () => getStore({ name: "games", consistency: "strong" });

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export function passcode() {
  return (Netlify.env.get("HUB_PASSCODE") || "").trim();
}

export function passcodeOk(req) {
  const expected = passcode();
  if (!expected) return false;
  const given = (req.headers.get("x-hub-passcode") || "").trim();
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export const clean = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
