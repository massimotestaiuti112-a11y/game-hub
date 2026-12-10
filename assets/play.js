import { loadGame } from "./games.js";

const root = document.getElementById("play");
const id = new URLSearchParams(location.search).get("game") || "";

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

function notFound() {
  root.replaceChildren(
    el("div", { class: "notice" }, [
      el("p", { text: "That game isn't here." }),
      el("a", { class: "btn", href: "./", text: "Back to all games" }),
    ])
  );
}

async function main() {
  let g;
  try {
    g = await loadGame(id);
  } catch (err) {
    console.warn(err);
    return notFound();
  }

  document.title = `${g.title} · Game Hub`;

  // Games run sandboxed: scripts work, but they can't touch the hub,
  // navigate the page, or read the hub's storage.
  const frame = el("iframe", {
    src: g.url,
    title: g.title,
    sandbox: "allow-scripts allow-pointer-lock allow-forms",
    allow: "fullscreen; gamepad; autoplay",
    loading: "eager",
  });

  const stage = el("div", { class: "stage" }, [frame]);
  stage.style.setProperty("--aspect", g.aspect);

  const fullscreen = el("button", { class: "btn", type: "button", text: "⛶ Fullscreen" });
  fullscreen.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else stage.requestFullscreen?.().catch(() => {});
    frame.focus();
  });
  if (!document.fullscreenEnabled) fullscreen.hidden = true;

  const restart = el("button", { class: "btn", type: "button", text: "↻ Restart" });
  restart.addEventListener("click", () => {
    frame.src = g.url;
    frame.focus();
  });

  frame.addEventListener("load", () => frame.focus());

  const about = el("section", { class: "about" }, [
    el("div", {}, [
      el("h2", { text: "About" }),
      el("p", { text: g.description || "No description yet." }),
      g.tags.length ? el("div", { class: "tags" }, g.tags.map((t) => el("span", { class: "tag", text: t }))) : null,
    ]),
    g.controls ? el("div", {}, [el("h2", { text: "Controls" }), el("p", { text: g.controls })]) : null,
  ]);

  root.replaceChildren(
    el("div", { class: "play-head" }, [
      el("div", {}, [el("h1", { text: g.title }), el("p", { class: "by", text: `by ${g.author}` })]),
      el("span", { class: "spacer" }),
      el("div", { class: "play-actions" }, [restart, fullscreen]),
    ]),
    stage,
    about
  );
}

main();
