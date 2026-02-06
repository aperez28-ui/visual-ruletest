const canvases = {
  sigil: document.getElementById("sigil"),
  behavior: document.getElementById("behavior"),
  gesture: document.getElementById("gesture"),
  atmosphere: document.getElementById("atmosphere"),
};

const pointer = {
  sigil: { x: 0.5, y: 0.5 },
  behavior: { x: 0.5, y: 0.5 },
  gesture: { x: 0.5, y: 0.5, active: false, vx: 0, vy: 0 },
  atmosphere: { x: 0.5, y: 0.5 },
};

const states = {};

function createState(canvas) {
  const ctx = canvas.getContext("2d");
  return { canvas, ctx, width: 0, height: 0, dpr: 1, time: 0 };
}

function resize(state) {
  const rect = state.canvas.getBoundingClientRect();
  state.width = rect.width;
  state.height = rect.height;
  state.dpr = Math.max(1, window.devicePixelRatio || 1);
  state.canvas.width = Math.round(rect.width * state.dpr);
  state.canvas.height = Math.round(rect.height * state.dpr);
  state.ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
}

function initStates() {
  states.sigil = createState(canvases.sigil);
  states.behavior = createState(canvases.behavior);
  states.gesture = createState(canvases.gesture);
  states.atmosphere = createState(canvases.atmosphere);
  Object.values(states).forEach(resize);
}

function clear(ctx, w, h, alpha = 1) {
  ctx.fillStyle = `rgba(5, 7, 11, ${alpha})`;
  ctx.fillRect(0, 0, w, h);
}

function project(point, scale, depth) {
  const z = depth / (depth + point.z);
  return { x: point.x * z * scale, y: point.y * z * scale };
}

function drawWireGlobe(ctx, cx, cy, radius, t, tilt = 0.4) {
  ctx.strokeStyle = "rgba(154, 215, 255, 0.35)";
  ctx.lineWidth = 1;

  const latLines = 6;
  const lonLines = 10;
  for (let i = 1; i < latLines; i += 1) {
    const lat = (i / latLines - 0.5) * Math.PI;
    const r = Math.cos(lat) * radius;
    const y = Math.sin(lat) * radius;
    ctx.beginPath();
    for (let j = 0; j <= 60; j += 1) {
      const theta = (j / 60) * Math.PI * 2 + t * 0.3;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const p = project({ x, y: y * Math.cos(tilt) - z * Math.sin(tilt), z: y * Math.sin(tilt) + z * Math.cos(tilt) }, 1, radius * 2.8);
      if (j === 0) ctx.moveTo(cx + p.x, cy + p.y);
      else ctx.lineTo(cx + p.x, cy + p.y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < lonLines; i += 1) {
    const lon = (i / lonLines) * Math.PI * 2 + t * 0.25;
    ctx.beginPath();
    for (let j = 0; j <= 60; j += 1) {
      const lat = (j / 60 - 0.5) * Math.PI;
      const x = Math.cos(lat) * Math.cos(lon) * radius;
      const z = Math.cos(lat) * Math.sin(lon) * radius;
      const y = Math.sin(lat) * radius;
      const p = project({ x, y: y * Math.cos(tilt) - z * Math.sin(tilt), z: y * Math.sin(tilt) + z * Math.cos(tilt) }, 1, radius * 2.8);
      if (j === 0) ctx.moveTo(cx + p.x, cy + p.y);
      else ctx.lineTo(cx + p.x, cy + p.y);
    }
    ctx.stroke();
  }
}

function drawCube(ctx, cx, cy, size, t, tilt = 0.5) {
  const s = size / 2;
  const verts = [
    { x: -s, y: -s, z: -s },
    { x: s, y: -s, z: -s },
    { x: s, y: s, z: -s },
    { x: -s, y: s, z: -s },
    { x: -s, y: -s, z: s },
    { x: s, y: -s, z: s },
    { x: s, y: s, z: s },
    { x: -s, y: s, z: s },
  ];

  const rotY = t * 0.6;
  const rotX = tilt;
  const projected = verts.map((v) => {
    let x = v.x * Math.cos(rotY) - v.z * Math.sin(rotY);
    let z = v.x * Math.sin(rotY) + v.z * Math.cos(rotY);
    let y = v.y * Math.cos(rotX) - z * Math.sin(rotX);
    z = v.y * Math.sin(rotX) + z * Math.cos(rotX);
    const p = project({ x, y, z }, 1, size * 2.2);
    return { x: cx + p.x, y: cy + p.y };
  });

  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];

  ctx.strokeStyle = "rgba(245, 211, 156, 0.35)";
  ctx.lineWidth = 1.2;
  edges.forEach(([a, b]) => {
    ctx.beginPath();
    ctx.moveTo(projected[a].x, projected[a].y);
    ctx.lineTo(projected[b].x, projected[b].y);
    ctx.stroke();
  });
}

function drawSigil2D(ctx, cx, cy, scale, angle, compress, glow) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(1, compress);
  ctx.strokeStyle = `rgba(232, 236, 245, ${0.8 + glow})`;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(0, -32 * scale);
  ctx.lineTo(0, 32 * scale);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -12 * scale, 20 * scale, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 12 * scale, 20 * scale, -Math.PI * 0.8, -Math.PI * 0.2);
  ctx.stroke();

  ctx.fillStyle = `rgba(200, 215, 255, ${0.4 + glow})`;
  ctx.beginPath();
  ctx.moveTo(-7 * scale, -20 * scale);
  ctx.lineTo(0, -28 * scale);
  ctx.lineTo(7 * scale, -20 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawAtmosphere(ctx, w, h, t, intensity) {
  const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.6);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, `rgba(0,0,0,${0.55 + intensity * 0.2})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = `rgba(255,255,255,${0.03 + intensity * 0.015})`;
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y + Math.sin(t * 0.5 + y) * 0.4, w, 1);
  }
}

function stepSigil(state, dt) {
  state.time += dt;
  const p = pointer.sigil;
  clear(state.ctx, state.width, state.height, 0.9);
  drawWireGlobe(state.ctx, state.width / 2, state.height / 2, 70, state.time, 0.4 + p.y * 0.2);
  const angle = (p.x - 0.5) * 0.5 + Math.sin(state.time * 0.4) * 0.1;
  const compress = 0.9 + (1 - p.y) * 0.2;
  drawSigil2D(state.ctx, state.width / 2, state.height / 2, 1.1, angle, compress, 0.2);
}

function stepBehavior(state, dt) {
  state.time += dt;
  const p = pointer.behavior;
  clear(state.ctx, state.width, state.height, 0.88);
  drawWireGlobe(state.ctx, state.width / 2, state.height / 2, 80, state.time * 0.8, 0.5);
  drawCube(state.ctx, state.width / 2, state.height / 2, 120, state.time * 0.6, 0.6);
  const angle = Math.sin(state.time * 0.5) * (0.2 + p.x * 0.3);
  drawSigil2D(state.ctx, state.width / 2, state.height / 2, 1.1, angle, 1, 0.25);
}

function stepGesture(state, dt) {
  state.time += dt;
  clear(state.ctx, state.width, state.height, 0.85);
  const angle = (pointer.gesture.x - 0.5) * Math.PI * 0.7;
  const compress = 0.7 + (1 - pointer.gesture.y) * 0.6;
  drawCube(state.ctx, state.width / 2, state.height / 2, 110, state.time * 0.4 + angle, 0.6);
  drawSigil2D(state.ctx, state.width / 2, state.height / 2, 1.1, angle, compress, 0.3);
}

function stepAtmosphere(state, dt) {
  state.time += dt;
  const p = pointer.atmosphere;
  clear(state.ctx, state.width, state.height, 0.92);
  drawWireGlobe(state.ctx, state.width / 2, state.height / 2, 75, state.time * 0.5, 0.35 + p.x * 0.2);
  drawSigil2D(state.ctx, state.width / 2, state.height / 2, 1.1, Math.sin(state.time * 0.4) * 0.2, 1, 0.2);
  drawAtmosphere(state.ctx, state.width, state.height, state.time, p.y);
}

function animate(time) {
  const dt = (time - (animate.lastTime || time)) * 0.001;
  animate.lastTime = time;

  stepSigil(states.sigil, dt);
  stepBehavior(states.behavior, dt);
  stepGesture(states.gesture, dt);
  stepAtmosphere(states.atmosphere, dt);

  requestAnimationFrame(animate);
}

function applyPointer(event, target) {
  const rect = target.canvas.getBoundingClientRect();
  target.pointer.x = (event.clientX - rect.left) / rect.width;
  target.pointer.y = (event.clientY - rect.top) / rect.height;
}

canvases.sigil.addEventListener("pointermove", (event) => applyPointer(event, { canvas: canvases.sigil, pointer: pointer.sigil }));
canvases.behavior.addEventListener("pointermove", (event) => applyPointer(event, { canvas: canvases.behavior, pointer: pointer.behavior }));
canvases.atmosphere.addEventListener("pointermove", (event) => applyPointer(event, { canvas: canvases.atmosphere, pointer: pointer.atmosphere }));

canvases.gesture.addEventListener("pointerdown", (event) => {
  pointer.gesture.active = true;
  canvases.gesture.setPointerCapture(event.pointerId);
  applyPointer(event, { canvas: canvases.gesture, pointer: pointer.gesture });
});

canvases.gesture.addEventListener("pointermove", (event) => {
  if (!pointer.gesture.active) return;
  applyPointer(event, { canvas: canvases.gesture, pointer: pointer.gesture });
});

canvases.gesture.addEventListener("pointerup", () => {
  pointer.gesture.active = false;
});

window.addEventListener("resize", () => {
  Object.values(states).forEach(resize);
});

initStates();
requestAnimationFrame(animate);
