import { el, icon, cover, avatar, timeAgo } from "./ui.js";
import { loadAll } from "./data.js";
import { pickFile, enablePageDrop } from "./upload.js";

const grid = document.getElementById("grid");
const search = document.getElementById("search");
const chipsEl = document.getElementById("chips");
const statsEl = document.getElementById("stats");
const featuredEl = document.getElementById("featured");

let games = [];
let activeTag = null;

const href = (g) => (g.kind === "upload" ? `play.html?u=${encodeURIComponent(g.id)}` : `play.html?game=${encodeURIComponent(g.id)}`);
const isNew = (g) => g.createdAt && Date.now() - new Date(g.createdAt).getTime() < 3 * 86400e3;

function card(g, i) {
  const a = el("a", { class: "card", href: href(g) }, [
    cover(g, { pill: isNew(g) ? "New" : null }),
    el("div", { class: "card-body" }, [
      el("div", { class: "card-top" }, [
        el("h3", { class: "card-title", text: g.title }),
        g.tags[0] ? el("span", { class: "card-tag", text: g.tags[0] }) : null,
      ]),
      el("p", { class: "card-desc", text: g.description || "No description yet. Press play and find out." }),
      el("span", { class: "maker" }, [avatar(g.author), g.author, g.createdAt ? el("span", { style: "color:var(--faint)", text: `· ${timeAgo(g.createdAt)}` }) : null]),
    ]),
  ]);
  a.style.animationDelay = `${Math.min(i, 12) * 40}ms`;
  return a;
}

function featured(g) {
  return el("a", { class: "featured", href: href(g) }, [
    cover(g),
    el("div", { class: "featured-body" }, [
      el("span", { class: "featured-kicker", text: g.kind === "upload" ? "Just added" : "Featured" }),
      el("h2", { class: "featured-title", text: g.title }),
      el("span", { class: "maker" }, [avatar(g.author), `by ${g.author}`]),
      g.description ? el("p", { class: "featured-desc", text: g.description }) : null,
      el("span", { class: "btn btn-primary btn-lg" }, [icon("play", true), "Play now"]),
    ]),
  ]);
}

function render() {
  const q = search.value.trim().toLowerCase();
  const shown = games.filter((g) => {
    if (activeTag && !g.tags.includes(activeTag)) return false;
    if (!q) return true;
    return [g.title, g.author, g.description, ...g.tags].join(" ").toLowerCase().includes(q);
  });
  grid.replaceChildren(
    ...(shown.length
      ? shown.map(card)
      : [el("p", { class: "empty", text: games.length ? "Nothing matches that. Try another word." : "No games yet. Drop one in and be the first." })])
  );
}

function renderChips() {
  const tags = [...new Set(games.flatMap((g) => g.tags))].sort();
  const make = (label, value) =>
    el("button", {
      class: "chip",
      type: "button",
      "aria-pressed": String(activeTag === value),
      text: label,
      onclick: () => { activeTag = value; renderChips(); render(); },
    });
  chipsEl.replaceChildren(...(tags.length ? [make("All", null), ...tags.map((t) => make(t, t))] : []));
}

async function main() {
  grid.replaceChildren(...Array.from({ length: 6 }, () => el("div", { class: "skeleton" })));
  games = await loadAll();
  if (!games.length && location.protocol === "file:") {
    grid.replaceChildren(el("p", { class: "empty", text: "Open the hub through a local web server to see the games (see README)." }));
    return;
  }
  const makers = new Set(games.map((g) => g.author.toLowerCase())).size;
  statsEl.textContent = `${games.length} game${games.length === 1 ? "" : "s"} · ${makers} maker${makers === 1 ? "" : "s"}`;
  if (games.length) featuredEl.replaceChildren(featured(games[0]));
  renderChips();
  render();
}

search.addEventListener("input", render);
addEventListener("keydown", (e) => {
  if (e.key === "/" && !/input|textarea/i.test(document.activeElement?.tagName || "")) {
    e.preventDefault();
    search.focus();
  }
});

for (const id of ["add-btn", "hero-add"]) document.getElementById(id).addEventListener("click", pickFile);
const dz = document.getElementById("dropzone");
dz.addEventListener("click", (e) => { if (!e.target.closest("a")) pickFile(); });
dz.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickFile(); } });
addEventListener("dragenter", () => dz.classList.add("over"));
addEventListener("drop", () => dz.classList.remove("over"));
addEventListener("dragleave", (e) => { if (!e.relatedTarget) dz.classList.remove("over"); });
enablePageDrop();

main();
