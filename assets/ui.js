// Small UI helpers shared by the hub pages.

export function el(tag, props = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k === "style") n.style.cssText = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const c of [].concat(children)) if (c !== null && c !== undefined && c !== false) n.append(c);
  return n;
}

const PATHS = {
  play: '<path d="M7 4.5v15l12.5-7.5z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  upload: '<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  restart: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  share: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};

export function icon(name, filled = false) {
  const span = document.createElement("span");
  span.style.display = "contents";
  span.innerHTML = filled
    ? `<svg viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`
    : `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PATHS[name]}</svg>`;
  return span.firstElementChild;
}

function hash(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

// Two harmonious hues from any string.
export function palette(text) {
  const h = hash(text);
  const a = h % 360;
  const b = (a + 40 + ((h >> 9) % 80)) % 360;
  const c = (a + 180 + ((h >> 3) % 60)) % 360;
  return { a, b, c, seed: h };
}

// Generated cover art: soft blurred colour blobs, faint rings, a big serif initial.
export function art(title) {
  const p = palette(title);
  const wrap = el("div", { class: "art" });
  wrap.style.background = `linear-gradient(135deg, hsl(${p.a} 65% 22%), hsl(${p.b} 70% 14%))`;
  const blobs = [
    [p.a, 75, 55, -10, -20, 70],
    [p.b, 80, 60, 45, 20, 75],
    [p.c, 70, 58, 10, 55, 55],
  ];
  blobs.forEach(([hue, s, l, x, y, size], i) => {
    const jitter = ((p.seed >> (i * 5)) % 20) - 10;
    wrap.append(el("div", {
      class: "blob",
      style: `background:hsl(${hue} ${s}% ${l}%);left:${x + jitter}%;top:${y - jitter}%;width:${size}%;height:${size * 1.5}%;opacity:.85`,
    }));
  });
  wrap.append(el("div", { class: "rings" }));
  const letter = [...String(title).trim()][0] || "?";
  wrap.append(el("div", { class: "glyph", text: letter.toUpperCase() }));
  return wrap;
}

export function cover(game, { badge = true, pill = null } = {}) {
  const inner = el("div", { class: "cover-inner" });
  if (game.thumbnail) {
    const img = el("img", { src: game.thumbnail, alt: "", loading: "lazy", decoding: "async" });
    img.addEventListener("error", () => inner.replaceChildren(art(game.title)));
    inner.append(img);
  } else {
    inner.append(art(game.title));
  }
  return el("div", { class: "cover" }, [
    inner,
    pill ? el("span", { class: "pill", text: pill }) : null,
    badge ? el("span", { class: "play-badge" }, [icon("play", true)]) : null,
  ]);
}

export function avatar(name) {
  const p = palette(name);
  const a = el("span", { class: "avatar", text: (String(name).trim()[0] || "?").toUpperCase() });
  a.style.background = `linear-gradient(135deg, hsl(${p.a} 70% 55%), hsl(${p.b} 70% 45%))`;
  return a;
}

let toastTimer;
export function toast(message) {
  let t = document.querySelector(".toast");
  if (!t) {
    t = el("div", { class: "toast", role: "status", "aria-live": "polite" });
    document.body.append(t);
  }
  t.textContent = message;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

export function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (!isFinite(s)) return "";
  if (s < 60) return "just now";
  const units = [[60, "minute"], [3600, "hour"], [86400, "day"], [604800, "week"], [2629800, "month"], [31557600, "year"]];
  let [div, name] = units[0];
  for (const u of units) if (s >= u[0]) [div, name] = u;
  const n = Math.floor(s / div);
  return `${n} ${name}${n === 1 ? "" : "s"} ago`;
}
