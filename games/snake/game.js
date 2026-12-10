// Snake: a tiny sample game for the hub.
(() => {
  const N = 20; // grid size
  const canvas = document.getElementById("c");
  const ctx = canvas.getContext("2d");
  const hud = document.getElementById("hud");
  const msg = document.getElementById("msg");

  let snake, dir, nextDir, food, score, best = 0, running = false, over = false, acc = 0, last = 0;

  try { best = Number(localStorage.getItem("snake-best")) || 0; } catch (e) { /* sandboxed: no storage */ }

  function reset() {
    snake = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }];
    dir = { x: 1, y: 0 };
    nextDir = dir;
    score = 0;
    over = false;
    placeFood();
    updateHud();
  }

  function placeFood() {
    do {
      food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) };
    } while (snake.some((s) => s.x === food.x && s.y === food.y));
  }

  function updateHud() {
    hud.textContent = `Score ${score} · Best ${best}`;
  }

  function show(title, sub) {
    msg.innerHTML = "";
    if (!title) return;
    const box = document.createElement("div");
    const b = document.createElement("b");
    b.textContent = title;
    const s = document.createElement("span");
    s.textContent = sub;
    box.append(b, s);
    msg.append(box);
  }

  function turn(x, y) {
    if (over) { reset(); }
    if (!running) { running = true; show(); }
    if (x === -dir.x && y === -dir.y) return; // no reversing
    nextDir = { x, y };
  }

  function step() {
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    const hitWall = head.x < 0 || head.y < 0 || head.x >= N || head.y >= N;
    const hitSelf = snake.some((s) => s.x === head.x && s.y === head.y);
    if (hitWall || hitSelf) {
      running = false;
      over = true;
      if (score > best) {
        best = score;
        try { localStorage.setItem("snake-best", String(best)); } catch (e) {}
      }
      updateHud();
      show("Game over", `Score ${score}. Press an arrow key or swipe to play again`);
      return;
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score++;
      updateHud();
      placeFood();
    } else {
      snake.pop();
    }
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(innerWidth * dpr);
    canvas.height = Math.floor(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw() {
    const W = innerWidth, H = innerHeight;
    const cell = Math.floor(Math.min(W, H) / N);
    const ox = Math.floor((W - cell * N) / 2), oy = Math.floor((H - cell * N) / 2);
    ctx.fillStyle = "#0f1115";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#161922";
    ctx.fillRect(ox, oy, cell * N, cell * N);

    const r = cell * 0.28;
    const pad = Math.max(1, cell * 0.08);
    ctx.fillStyle = "#ff5d73";
    roundRect(ox + food.x * cell + pad, oy + food.y * cell + pad, cell - pad * 2, cell - pad * 2, cell);

    snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? "#a7f3d0" : `hsl(158 64% ${Math.max(38, 62 - i)}%)`;
      roundRect(ox + s.x * cell + pad, oy + s.y * cell + pad, cell - pad * 2, cell - pad * 2, r);
    });
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, Math.min(r, w / 2)) : ctx.rect(x, y, w, h);
    ctx.fill();
  }

  function loop(t) {
    const speed = Math.max(60, 130 - score * 3); // ms per move
    acc += t - last;
    last = t;
    if (running) {
      while (acc >= speed) { step(); acc -= speed; if (!running) break; }
    } else {
      acc = 0;
    }
    draw();
    requestAnimationFrame(loop);
  }

  const keys = {
    ArrowUp: [0, -1], KeyW: [0, -1],
    ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0],
    ArrowRight: [1, 0], KeyD: [1, 0],
  };
  addEventListener("keydown", (e) => {
    const k = keys[e.code];
    if (!k) return;
    e.preventDefault();
    turn(k[0], k[1]);
  });

  let touch = null;
  addEventListener("pointerdown", (e) => { touch = { x: e.clientX, y: e.clientY }; });
  addEventListener("pointerup", (e) => {
    if (!touch) return;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    touch = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) { if (!running) turn(dir.x, dir.y); return; }
    if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0);
    else turn(0, Math.sign(dy));
  });

  addEventListener("resize", resize);
  resize();
  reset();
  requestAnimationFrame((t) => { last = t; loop(t); });
})();
