import { loadIndex, loadGame, fallbackColor } from "./games.js";

const grid = document.getElementById("grid");
const search = document.getElementById("search");
const chipsEl = document.getElementById("chips");
const countEl = document.getElementById("count");

let games = [];
let activeTag = null;

function el(tag, props = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else n.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) n.append(c);
  return n;
}

function card(g) {
  const thumb = el("div", { class: "thumb" });
  if (g.thumbnail) {
    const img = el("img", { src: g.thumbnail, alt: "", loading: "lazy" });
    img.addEventListener("error", () => thumb.replaceChildren(fallback(g)));
    thumb.append(img);
  } else {
    thumb.append(fallback(g));
  }
  return el("a", { class: "card", href: `play.html?game=${encodeURIComponent(g.id)}` }, [
    thumb,
    el("div", { class: "card-body" }, [
      el("h3", { class: "card-title", text: g.title }),
      el("p", { class: "card-meta", text: `by ${g.author}` }),
      g.description ? el("p", { class: "card-desc", text: g.description }) : null,
    ]),
  ]);
}

function fallback(g) {
  const f = el("div", { class: "thumb-fallback", text: g.title.charAt(0).toUpperCase() });
  f.style.background = fallbackColor(g.title);
  return f;
}

function render() {
  const q = search.value.trim().toLowerCase();
  const shown = games.filter((g) => {
    if (activeTag && !g.tags.includes(activeTag)) return false;
    if (!q) return true;
    return [g.title, g.author, g.description, ...g.tags].join(" ").toLowerCase().includes(q);
  });
  grid.replaceChildren(...(shown.length ? shown.map(card) : [el("p", { class: "empty", text: games.length ? "No games match that." : "No games yet. Be the first to add one!" })]));
  countEl.textContent = `${games.length} game${games.length === 1 ? "" : "s"}`;
}

function renderChips() {
  const tags = [...new Set(games.flatMap((g) => g.tags))].sort();
  const make = (label, value) => {
    const b = el("button", { class: "chip", type: "button", "aria-pressed": String(activeTag === value), text: label });
    b.addEventListener("click", () => {
      activeTag = value;
      renderChips();
      render();
    });
    return b;
  };
  chipsEl.replaceChildren(...(tags.length ? [make("All", null), ...tags.map((t) => make(t, t))] : []));
}

async function main() {
  grid.replaceChildren(...Array.from({ length: 4 }, () => el("div", { class: "skeleton" })));
  try {
    const ids = await loadIndex();
    const results = await Promise.allSettled(ids.map(loadGame));
    games = results.filter((r) => r.status === "fulfilled").map((r) => r.value);
    results.filter((r) => r.status === "rejected").forEach((r) => console.warn(r.reason));
  } catch (err) {
    console.error(err);
    const hint = location.protocol === "file:" ? " Open the hub through a local web server (see README)." : "";
    grid.replaceChildren(el("p", { class: "empty", text: `Couldn't load the games.${hint}` }));
    return;
  }
  renderChips();
  render();
}

search.addEventListener("input", render);
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement !== search) {
    e.preventDefault();
    search.focus();
  }
});

main();
