// Dodge: move left and right, avoid the falling blocks, last as long as you can.
(() => {
  const canvas = document.getElementById("c");
  const ctx = canvas.getContext("2d");
  const hud = document.getElementById("hud");
  const msg = document.getElementById("msg");

  let W = 0, H = 0;
  let player, blocks, time, spawnIn, running = false, best = 0, last = 0;
  const held = { left: false, right: false };
  let pointerX = null;

  try { best = Number(localStorage.getItem("dodge-best")) || 0; } catch (e) { /* sandboxed: no storage */ }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    W = innerWidth; H = innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (player) player.y = H - player.size - 18;
  }

  function reset() {
    const size = Math.max(18, Math.min(W, H) * 0.06);
    player = { x: W / 2 - size / 2, y: H - size - 18, size };
    blocks = [];
    time = 0;
    spawnIn = 0;
  }

  function start() {
    reset();
    running = true;
    msg.innerHTML = "";
  }

  function end() {
    running = false;
    if (time > best) {
      best = time;
      try { localStorage.setItem("dodge-best", String(best)); } catch (e) {}
    }
    const box = document.createElement("div");
    const b = document.createElement("b");
    b.textContent = `${time.toFixed(1)} seconds`;
    const s = document.createElement("span");
    s.textContent = "Press space or tap to try again";
    box.append(b, s);
    msg.replaceChildren(box);
  }

  function update(dt) {
    time += dt;
    const difficulty = 1 + time / 12;

    // Player movement: keys, or follow the finger / mouse.
    const speed = W * 0.9;
    if (pointerX !== null) {
      const target = pointerX - player.size / 2;
      player.x += Math.max(-speed * dt, Math.min(speed * dt, target - player.x));
    } else {
      if (held.left) player.x -= speed * dt;
      if (held.right) player.x += speed * dt;
    }
    player.x = Math.max(0, Math.min(W - player.size, player.x));

    // Spawn blocks faster over time.
    spawnIn -= dt;
    if (spawnIn <= 0) {
      const w = (0.04 + Math.random() * 0.08) * W;
      blocks.push({ x: Math.random() * (W - w), y: -w, w, h: w * (0.5 + Math.random() * 0.5), v: H * (0.35 + Math.random() * 0.3) * difficulty, hue: 260 + Math.random() * 80 });
      spawnIn = Math.max(0.12, 0.55 / difficulty);
    }

    for (const b of blocks) b.y += b.v * dt;
    blocks = blocks.filter((b) => b.y < H + 10);

    const p = player, m = p.size * 0.12; // forgiving hitbox
    for (const b of blocks) {
      if (p.x + m < b.x + b.w && p.x + p.size - m > b.x && p.y + m < b.y + b.h && p.y + p.size - m > b.y) {
        end();
        break;
      }
    }
  }

  function draw() {
    ctx.fillStyle = "#10101a";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#1a1a28";
    ctx.fillRect(0, H - 12, W, 12);

    for (const b of blocks) {
      ctx.fillStyle = `hsl(${b.hue} 80% 65%)`;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(b.x, b.y, b.w, b.h, 6) : ctx.rect(b.x, b.y, b.w, b.h);
      ctx.fill();
    }
    if (player) {
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(player.x, player.y, player.size, player.size, player.size * 0.3) : ctx.rect(player.x, player.y, player.size, player.size);
      ctx.fill();
    }
    hud.textContent = `${(time || 0).toFixed(1)}s · Best ${best.toFixed(1)}s`;
  }

  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (running) update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  addEventListener("keydown", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") { held.left = true; pointerX = null; e.preventDefault(); }
    if (e.code === "ArrowRight" || e.code === "KeyD") { held.right = true; pointerX = null; e.preventDefault(); }
    if ((e.code === "Space" || e.code === "Enter") && !running) { e.preventDefault(); start(); }
  });
  addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") held.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") held.right = false;
  });
  addEventListener("pointerdown", (e) => {
    if (!running) start();
    pointerX = e.clientX;
  });
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" || e.buttons) pointerX = e.clientX;
  });
  addEventListener("pointerup", (e) => {
    if (e.pointerType !== "mouse") pointerX = null;
  });

  addEventListener("resize", resize);
  resize();
  reset();
  requestAnimationFrame((t) => { last = t; loop(t); });
})();
