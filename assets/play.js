import { el, icon, art, avatar, toast, timeAgo } from "./ui.js";
import { loadFolderGame, loadUpload, removeUpload, serverConfig } from "./data.js";

const root = document.getElementById("play");
const params = new URLSearchParams(location.search);
const folderId = params.get("game");
const uploadId = params.get("u");

function notFound() {
  document.title = "Not found · Game Hub";
  root.replaceChildren(
    el("div", { class: "notice" }, [
      el("h1", {}, ["That game ", el("span", { class: "serif", text: "isn't here." })]),
      el("p", { text: "It may have been removed, or the link is off by a letter." }),
      el("a", { class: "btn btn-light", href: "./", text: "See all games" }),
    ])
  );
}

async function main() {
  let g;
  try {
    g = uploadId ? await loadUpload(uploadId) : await loadFolderGame(folderId || "");
  } catch (err) {
    console.warn(err);
    return notFound();
  }
  document.title = `${g.title} · Game Hub`;

  // Sandboxed: scripts run, but a game can't reach the hub, its storage, or navigate the page.
  const frame = el("iframe", {
    src: g.url,
    title: g.title,
    sandbox: "allow-scripts allow-pointer-lock allow-forms",
    allow: "fullscreen; gamepad; autoplay",
  });
  frame.addEventListener("load", () => frame.focus());

  const stage = el("div", { class: "stage" }, [frame]);
  stage.style.setProperty("--aspect", g.aspect);

  const actions = el("div", { class: "play-actions" }, [
    el("button", { class: "btn", type: "button", onclick: () => { frame.src = g.url; frame.focus(); } }, [icon("restart"), "Restart"]),
    el("button", {
      class: "btn", type: "button",
      onclick: async () => {
        try { await navigator.clipboard.writeText(location.href); toast("Link copied. Send it to a friend."); }
        catch { toast(location.href); }
      },
    }, [icon("share"), "Share"]),
    document.fullscreenEnabled
      ? el("button", {
          class: "btn btn-primary", type: "button",
          onclick: () => { document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen?.().catch(() => {}); frame.focus(); },
        }, [icon("expand"), "Fullscreen"])
      : null,
  ]);

  const backdrop = el("div", { class: "play-backdrop" });
  backdrop.append(g.thumbnail ? el("img", { src: g.thumbnail, alt: "", style: "width:100%;height:100%;object-fit:cover" }) : art(g.title));

  const details = el("div", { class: "panel" }, [
    el("h2", { text: "Details" }),
    el("div", { class: "meta-list" }, [
      el("div", {}, [el("span", { text: "Made by" }), el("span", { class: "maker", style: "color:var(--text)" }, [avatar(g.author), g.author])]),
      g.createdAt ? el("div", {}, [el("span", { text: "Added" }), el("span", { text: timeAgo(g.createdAt) })]) : null,
      g.controls ? el("div", { style: "display:block" }, [el("span", { text: "Controls", style: "display:block;margin-bottom:4px" }), el("span", { text: g.controls, style: "color:var(--text)" })]) : null,
    ]),
  ]);

  // Uploaded games can be taken down by whoever knows the hub passcode.
  if (g.kind === "upload") {
    const cfg = await serverConfig();
    if (cfg?.passcodeRequired) {
      details.append(el("div", { style: "margin-top:18px" }, [
        el("button", {
          class: "link-btn", type: "button", text: "Remove this game",
          onclick: async () => {
            let pass = "";
            try { pass = localStorage.getItem("gamehub-passcode") || ""; } catch (e) {}
            pass = prompt(`Remove "${g.title}" from the hub for everyone? Enter the hub passcode to confirm.`, pass) ?? null;
            if (pass === null) return;
            try { await removeUpload(g.id, pass); location.href = "./"; }
            catch (err) { toast(err.message); }
          },
        }),
      ]));
    }
  }

  root.replaceChildren(
    el("section", { class: "play-hero" }, [
      backdrop,
      el("a", { class: "back-link", href: "./" }, [icon("back"), "All games"]),
      el("div", { class: "play-head" }, [
        el("div", {}, [el("h1", { text: g.title }), el("span", { class: "maker" }, [avatar(g.author), `by ${g.author}`])]),
        el("span", { class: "spacer" }),
        actions,
      ]),
    ]),
    el("div", { class: "stage-wrap" }, [stage]),
    el("section", { class: "about" }, [
      el("div", { class: "panel" }, [
        el("h2", { text: "About" }),
        el("p", { text: g.description || "No description yet. Press play and find out." }),
        g.tags.length ? el("div", { class: "tags" }, g.tags.map((t) => el("span", { class: "tag", text: t }))) : null,
      ]),
      details,
    ])
  );

  if (params.get("new")) {
    toast("Your game is live. Share the link!");
    history.replaceState(null, "", `play.html?u=${encodeURIComponent(g.id)}`);
  }
}

main();
