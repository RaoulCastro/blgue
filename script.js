(() => {
  "use strict";

  const IMAGES = {
    base: "images/skicker_meme.png",
    touched: "images/sticker_meme_2.png",
    moving: "images/sticker_meme_3.png",
    final: "images/sticker_meme_4.png",
  };

  const FINAL_DELAY = 1500;
  const MOVE_DELAY = 400;
  const FOLLOW_SPEED = 0.15;
  const MOVE_THRESHOLD = 4;
  const SIDE_GAP = 28;

  const EGG_INTERVAL = 350;
  const MAX_EGGS = 40;
  const GRAVITY = 0.6;
  const EGG_LIFETIME = 6000;

  const sticker = document.getElementById("sticker");
  const eggsLayer = document.getElementById("eggs");
  const banner = document.getElementById("banner");

  Object.values(IMAGES).forEach((src) => { new Image().src = src; });

  const state = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    targetX: window.innerWidth / 2,
    targetY: window.innerHeight / 2,
    active: false,
    hover: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    activeSince: 0,
    movingSince: 0,
    mode: "base",
    lastEgg: 0,
  };

  const eggs = [];

  function setMode(mode) {
    if (state.mode === mode) return;
    state.mode = mode;
    sticker.src = IMAGES[mode];
    banner.classList.toggle("show", mode === "final");
    if (mode !== "final") clearEggs();
  }

  function clearEggs() {
    eggs.forEach((egg) => egg.el.remove());
    eggs.length = 0;
  }

  function setTargetBeside(clientX, clientY) {
    const w = sticker.offsetWidth || 200;
    const h = sticker.offsetHeight || 200;
    const placeRight = clientX < window.innerWidth / 2;
    const offsetX = w * 0.55 + SIDE_GAP;
    let targetX = placeRight ? clientX + offsetX : clientX - offsetX;
    const halfW = w / 2;
    const halfH = h / 2;
    targetX = Math.min(window.innerWidth - halfW, Math.max(halfW, targetX));
    let targetY = clientY;
    targetY = Math.min(window.innerHeight - halfH, Math.max(halfH, targetY));
    state.targetX = targetX;
    state.targetY = targetY;
  }

  function spawnEgg() {
    if (eggs.length >= MAX_EGGS) return;
    const el = document.createElement("div");
    el.className = "egg";
    eggsLayer.appendChild(el);
    eggs.push({
      el,
      x: state.x - 13 + (Math.random() - 0.5) * 30,
      y: state.y + sticker.offsetHeight * 0.35,
      vx: (Math.random() - 0.5) * 3,
      vy: 0,
      rot: (Math.random() - 0.5) * 40,
      born: performance.now(),
      resting: false,
      fading: false,
    });
  }

  function updateEggs(now) {
    const floor = window.innerHeight - 34;
    for (let i = eggs.length - 1; i >= 0; i--) {
      const egg = eggs[i];
      if (!egg.resting) {
        egg.vy += GRAVITY;
        egg.x += egg.vx;
        egg.y += egg.vy;
        if (egg.y >= floor) {
          egg.y = floor;
          egg.vy *= -0.35;
          egg.vx *= 0.7;
          if (Math.abs(egg.vy) < 1.5) { egg.vy = 0; egg.resting = true; }
        }
      }
      const age = now - egg.born;
      if (age > EGG_LIFETIME && !egg.fading) {
        egg.fading = true;
        egg.el.classList.add("fade");
        setTimeout(() => {
          egg.el.remove();
          const idx = eggs.indexOf(egg);
          if (idx !== -1) eggs.splice(idx, 1);
        }, 800);
      }
      egg.el.style.transform =
        `translate(${egg.x}px, ${egg.y}px) rotate(${egg.rot}deg)`;
    }
  }

  function isHoverPointer(e) {
    return e.pointerType === "mouse" || e.pointerType === "pen";
  }

  function engage(e) {
    setTargetBeside(e.clientX, e.clientY);
    if (state.active) return;
    state.active = true;
    state.moved = false;
    state.activeSince = performance.now();
    state.movingSince = 0;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    setMode("touched");
  }

  function release() {
    state.active = false;
    state.hover = false;
    state.moved = false;
    state.activeSince = 0;
    state.movingSince = 0;
    setMode("base");
  }

  function noteMovement(e) {
    const dist = Math.hypot(e.clientX - state.lastX, e.clientY - state.lastY);
    if (dist > MOVE_THRESHOLD) {
      if (!state.moved) {
        state.moved = true;
        state.movingSince = performance.now();
        if (state.mode === "touched") setMode("moving");
      }
      state.lastX = e.clientX;
      state.lastY = e.clientY;
    }
  }

  function onDown(e) {
    if (isHoverPointer(e)) state.hover = true;
    engage(e);
    e.preventDefault();
  }

  function onMove(e) {
    if (isHoverPointer(e)) {
      state.hover = true;
      engage(e);
      noteMovement(e);
      return;
    }
    if (!state.active) return;
    setTargetBeside(e.clientX, e.clientY);
    noteMovement(e);
  }

  function onUp(e) {
    if (isHoverPointer(e)) return;
    release();
  }

  window.addEventListener("pointerdown", onDown, { passive: false });
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  window.addEventListener("pointerleave", (e) => {
    if (e.target === document.documentElement || e.target === document.body) {
      release();
    }
  });
  document.addEventListener("mouseleave", release);
  window.addEventListener("blur", release);
  window.addEventListener("contextmenu", (e) => e.preventDefault());

  function loop(now) {
    state.x += (state.targetX - state.x) * FOLLOW_SPEED;
    state.y += (state.targetY - state.y) * FOLLOW_SPEED;

    const w = sticker.offsetWidth;
    const h = sticker.offsetHeight;
    let tilt = 0;

    if (state.mode === "moving" || state.mode === "final") {
      tilt = Math.sin(now / 60) * 8;
    }

    sticker.style.transform =
      `translate(${state.x - w / 2}px, ${state.y - h / 2}px) rotate(${tilt}deg)`;

    if (state.active && state.mode === "touched") {
      const elapsed = now - state.activeSince;
      if (state.moved || elapsed > MOVE_DELAY) {
        if (!state.movingSince) state.movingSince = state.activeSince;
        setMode("moving");
      }
    }

    if (
      state.active &&
      state.mode === "moving" &&
      now - state.activeSince > FINAL_DELAY
    ) {
      setMode("final");
      state.lastEgg = now;
    }

    if (state.mode === "final" && now - state.lastEgg > EGG_INTERVAL) {
      spawnEgg();
      state.lastEgg = now;
    }

    updateEggs(now);
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
