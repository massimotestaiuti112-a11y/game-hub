// Drag-and-drop (or pick) an .html file, preview it, publish it to the hub.
import { el, icon, art, toast } from "./ui.js";
import { serverConfig, publish } from "./data.js";

const MAX_BYTES = 4 * 1024 * 1024;
const KEY_NAME = "gamehub-name";
const KEY_PASS = "gamehub-passcode";

const remember = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const recall = (k) => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };

function prettySize(b) {
  return b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
}

function titleFrom(html, filename) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const t = m ? m[1].replace(/\s+/g, " ").trim() : "";
  if (t && t.length <= 60) return t;
  return filename.replace(/\.html?$/i, "").replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 60);
}

// ---- Fullscreen local preview (nothing is uploaded) ----
function previewHtml(html, title) {
  const frame = el("iframe", { title, sandbox: "allow-scripts allow-pointer-lock allow-forms", allow: "fullscreen; gamepad; autoplay" });
  frame.srcdoc = html;
  const dlg = el("dialog", { class: "sheet", style: "width:min(1100px,calc(100vw - 28px));max-height:none" }, [
    el("div", { style: "display:flex;align-items:center;gap:10px;padding:14px 16px 14px 22px" }, [
      el("strong", { text: title, style: "flex:1;letter-spacing:-.01em" }),
      el("button", { class: "btn icon-btn", type: "button", "aria-label": "Close preview", onclick: () => dlg.close() }, [icon("close")]),
    ]),
    el("div", { class: "stage", style: "border-radius:0;border:0;max-height:calc(100vh - 120px)" }, [frame]),
  ]);
  dlg.addEventListener("close", () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  frame.addEventListener("load", () => frame.focus());
}

// ---- Upload sheet ----
export async function openUpload(file) {
  if (!file) return;
  if (!/\.html?$/i.test(file.name) && file.type !== "text/html") {
    toast(/\.zip$/i.test(file.name) ? "Drop the game's .html file. Bigger games go in through GitHub." : "That's not an .html file.");
    return;
  }
  if (file.size > MAX_BYTES) {
    toast(`That file is ${prettySize(file.size)}. The limit is 4 MB.`);
    return;
  }
  const html = await file.text();
  const cfg = await serverConfig();
  const canPublish = !!(cfg && cfg.uploads);

  const title = el("input", { id: "f-title", maxlength: "60", required: true, value: titleFrom(html, file.name) });
  const author = el("input", { id: "f-author", maxlength: "40", required: true, placeholder: "Your name", value: recall(KEY_NAME) });
  const desc = el("textarea", { id: "f-desc", maxlength: "280", rows: "2", placeholder: "One line about your game (optional)" });
  const controls = el("input", { id: "f-controls", maxlength: "160", placeholder: "e.g. Arrow keys to move, space to jump" });
  const pass = el("input", { id: "f-pass", type: "password", autocomplete: "off", placeholder: "Ask the hub's owner", value: recall(KEY_PASS) });
  const error = el("p", { class: "error", role: "alert" });
  const head = el("div", { class: "sheet-head" }, [art(title.value), el("span", { class: "sheet-file", text: `${file.name} · ${prettySize(file.size)}` })]);
  title.addEventListener("input", () => head.replaceChild(art(title.value || "?"), head.firstChild));

  const publishBtn = el("button", { class: "btn btn-primary", type: "submit" }, [icon("upload"), "Publish to the hub"]);
  const tryBtn = el("button", { class: "btn", type: "button", onclick: () => previewHtml(html, title.value || "Preview") }, [icon("play", true), "Try it first"]);

  const form = el("form", { class: "sheet-body", method: "dialog" }, [
    el("h3", { text: canPublish ? "Add your game" : "Play your game" }),
    el("p", { class: "sub", text: canPublish ? "Give it a name and it goes live for everyone." : "You can play it right here on your device." }),
    canPublish ? null : el("p", { class: "note", text: "This copy of the hub can't save new games yet, so other people won't see it. Nothing gets uploaded." }),
    el("div", { class: "field" }, [el("label", { for: "f-title", text: "Game name" }), title]),
    canPublish ? el("div", { class: "row" }, [
      el("div", { class: "field" }, [el("label", { for: "f-author", text: "Made by" }), author]),
      cfg.passcodeRequired ? el("div", { class: "field" }, [el("label", { for: "f-pass", text: "Hub passcode" }), pass]) : null,
    ]) : null,
    canPublish ? el("div", { class: "field" }, [el("label", { for: "f-desc", text: "Description" }), desc]) : null,
    canPublish ? el("div", { class: "field" }, [el("label", { for: "f-controls", text: "Controls" }), controls]) : null,
    error,
    el("div", { class: "sheet-actions" }, canPublish ? [tryBtn, publishBtn] : [el("button", { class: "btn", type: "button", onclick: () => dlg.close() }, ["Cancel"]), el("button", { class: "btn btn-primary", type: "button", onclick: () => { dlg.close(); previewHtml(html, title.value || "Preview"); } }, [icon("play", true), "Play now"])]),
  ]);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!canPublish) return;
    error.textContent = "";
    if (!title.value.trim() || !author.value.trim()) {
      error.textContent = "Add a game name and your name.";
      return;
    }
    publishBtn.disabled = true;
    publishBtn.lastChild.textContent = "Publishing…";
    try {
      const saved = await publish({
        file: new File([html], file.name, { type: "text/html" }),
        title: title.value.trim(),
        author: author.value.trim(),
        description: desc.value.trim(),
        controls: controls.value.trim(),
        passcode: pass.value,
      });
      remember(KEY_NAME, author.value.trim());
      if (pass.value) remember(KEY_PASS, pass.value);
      location.href = `play.html?u=${encodeURIComponent(saved.id)}&new=1`;
    } catch (err) {
      error.textContent = err.message;
      publishBtn.disabled = false;
      publishBtn.lastChild.textContent = "Publish to the hub";
    }
  });

  const dlg = el("dialog", { class: "sheet", "aria-label": "Add your game" }, [
    head,
    el("button", { class: "btn icon-btn sheet-close", type: "button", "aria-label": "Close", onclick: () => dlg.close() }, [icon("close")]),
    form,
  ]);
  dlg.addEventListener("close", () => dlg.remove());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  document.body.append(dlg);
  dlg.showModal();
  (canPublish && !author.value ? author : title).focus();
}

// ---- Pick a file ----
export function pickFile() {
  const input = el("input", { type: "file", accept: ".html,.htm,text/html", style: "display:none" });
  input.addEventListener("change", () => { openUpload(input.files[0]); input.remove(); });
  document.body.append(input);
  input.click();
}

// ---- Drop anywhere on the page ----
export function enablePageDrop() {
  const overlay = el("div", { class: "drag-overlay", "aria-hidden": "true" }, [
    el("div", { class: "frame" }),
    el("div", { class: "msg" }, [
      el("div", { class: "drop-icon" }, [icon("upload")]),
      el("b", {}, ["Drop it ", el("span", { class: "serif grad-text", text: "right here" })]),
      el("span", { text: "Your .html game goes straight onto the hub." }),
    ]),
  ]);
  document.body.append(overlay);
  let depth = 0;
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
  addEventListener("dragenter", (e) => { if (!hasFiles(e)) return; e.preventDefault(); depth++; overlay.classList.add("show"); });
  addEventListener("dragover", (e) => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; });
  addEventListener("dragleave", (e) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) overlay.classList.remove("show"); });
  addEventListener("drop", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0;
    overlay.classList.remove("show");
    openUpload(e.dataTransfer.files[0]);
  });
}
