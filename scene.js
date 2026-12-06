/* =========================================================================
   SCENE — the full-screen 3D world behind the page.
   One scene, six "stations" (one per section) laid out along -Z. Scrolling
   flies the camera between them with a cinematic swoop (FOV kick, roll,
   warp streaks). Each station has its own centerpiece:
     hero: neural core · about: glass crystals · work: project constellation
     experience: helix road · stack: rotating tag sphere · contact: portal
   Also exposes THREE (+ addons) on window for robot.js.
   ========================================================================= */
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

window.THREE = THREE;
window.THREE_ADDONS = { EffectComposer, RenderPass, UnrealBloomPass, OutputPass, RoomEnvironment };

const P = window.PORTFOLIO;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = () => innerWidth < 760;
const canvas = document.getElementById("scene");

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
} catch (e) {
  document.body.classList.add("no-webgl");
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small() ? 1.3 : 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.setClearColor(0x03040a, 1);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x03040a, 0.02);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 500);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.55, 0.25);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const C = { cyan: new THREE.Color(0x4cc6ff), blue: new THREE.Color(0x2f7bff), violet: new THREE.Color(0x7a5cff), magenta: new THREE.Color(0x9a8cff), white: new THREE.Color(0xe8f0ff) };

/* ---------------- helpers ---------------- */
function glowSprite(color, size = 1, opacity = 1) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.25, "rgba(255,255,255,0.45)"); grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}
function fresnelMaterial(a, b, power = 2.4) {
  return new THREE.ShaderMaterial({
    uniforms: { uA: { value: a.clone() }, uB: { value: b.clone() }, uPow: { value: power }, uBoost: { value: 1 } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uA; uniform vec3 uB; uniform float uPow; uniform float uBoost; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), uPow); vec3 col = mix(uA, uB, f);
        gl_FragColor = vec4(col * (0.18 + f * 1.7) * uBoost, 0.25 + f * 0.75); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------------- stations ---------------- */
const IDS = ["hero", "about", "work", "experience", "stack", "contact"];
const GAP = 70;
const stations = IDS.map((id, i) => {
  const g = new THREE.Group(); g.position.set(0, 0, -i * GAP); scene.add(g);
  return { id, group: g, z: -i * GAP, update: () => {} };
});
const S = Object.fromEntries(stations.map((s) => [s.id, s]));
// desktop: centerpiece sits right of the text column; phones: centred, higher, smaller
function layoutStations() {
  const m = small();
  for (const s of stations) {
    const center = s.id === "contact";
    s.group.position.x = center || m ? 0 : 6.6;
    s.group.position.y = m ? (center ? 0 : 3.2) : 0;
    s.group.scale.setScalar(m ? 0.62 : 1);
  }
}

/* 1. HERO — neural core */
{
  const g = S.hero.group, core = new THREE.Group(); g.add(core);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(2.3, 64, 64), fresnelMaterial(C.blue, C.cyan));
  core.add(shell);
  const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 3), new THREE.MeshBasicMaterial({ color: 0x2a6cff }));
  core.add(inner);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(3.05, 2)),
    new THREE.LineBasicMaterial({ color: 0x5aa0ff, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }));
  core.add(wire);
  // particle shell
  const N = small() ? 1800 : 3600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const k = i + 0.5, phi = Math.acos(1 - (2 * k) / N), th = Math.PI * (1 + Math.sqrt(5)) * k, r = 3.7 + rand(-0.25, 0.25);
    pos.set([Math.cos(th) * Math.sin(phi) * r, Math.cos(phi) * r, Math.sin(th) * Math.sin(phi) * r], i * 3);
    const c = C.cyan.clone().lerp(C.violet, Math.random()); col.set([c.r, c.g, c.b], i * 3);
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); pg.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const shellPts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  core.add(shellPts);
  // orbit rings with satellites
  const rings = [[4.4, C.cyan, [1.2, 0.2, 0]], [5.1, C.violet, [0.4, 0.9, 0.3]], [5.8, C.magenta, [-0.6, 0.1, 0.9]]].map(([r, c, rot]) => {
    const holder = new THREE.Group(); holder.rotation.set(...rot); core.add(holder);
    holder.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 240), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85 })));
    const sat = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), new THREE.MeshBasicMaterial({ color: c }));
    sat.add(glowSprite(c, 1.1, 0.9)); holder.add(sat);
    return { holder, sat, r, speed: rand(0.25, 0.5) * (Math.random() < 0.5 ? -1 : 1) };
  });
  g.add(glowSprite(C.blue, 14, 0.22));
  // floor grid
  const grid = new THREE.GridHelper(120, 60, 0x2f7bff, 0x1a2a5a);
  grid.material.transparent = true; grid.material.opacity = 0.35; grid.position.set(-6.6, -5.5, -10);
  g.add(grid);
  S.hero.update = (t) => {
    core.rotation.y = t * 0.12; wire.rotation.x = t * 0.05; shellPts.rotation.y = -t * 0.06;
    inner.scale.setScalar(1 + Math.sin(t * 2.2) * 0.04);
    rings.forEach((r) => { const a = t * r.speed; r.sat.position.set(Math.cos(a) * r.r, Math.sin(a) * r.r, 0); r.holder.rotation.z += 0.0015; });
  };
}

/* 2. ABOUT — four glass crystals with glowing hearts */
{
  const g = S.about.group;
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.05, transmission: 1, thickness: 1.4, ior: 1.6,
    iridescence: 1, iridescenceIOR: 1.3, clearcoat: 1, envMapIntensity: 1.6, transparent: true });
  const geos = [new THREE.OctahedronGeometry(1.25, 0), new THREE.DodecahedronGeometry(1.05, 0), new THREE.IcosahedronGeometry(1.1, 0), new THREE.TetrahedronGeometry(1.35, 0)];
  const tints = [C.cyan, C.violet, C.magenta, C.blue];
  const crystals = geos.map((geo, i) => {
    const holder = new THREE.Group(); g.add(holder);
    const m = new THREE.Mesh(geo, glass); holder.add(m);
    const heart = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 24), new THREE.MeshBasicMaterial({ color: tints[i] }));
    heart.add(glowSprite(tints[i], 2.4, 0.8)); holder.add(heart);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: tints[i], transparent: true, opacity: 0.55 }));
    m.add(edges);
    const a = (i / 4) * Math.PI * 2;
    return { holder, m, a };
  });
  const light = new THREE.PointLight(0x7aa8ff, 40, 30); g.add(light);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.01, 8, 200), new THREE.MeshBasicMaterial({ color: 0x5aa0ff, transparent: true, opacity: 0.4 }));
  ring.rotation.x = Math.PI / 2.3; g.add(ring);
  S.about.update = (t) => {
    crystals.forEach((c, i) => {
      const a = c.a + t * 0.18;
      c.holder.position.set(Math.cos(a) * 3.3, Math.sin(t * 0.8 + i) * 0.5 + Math.sin(a) * 1.1, Math.sin(a) * 3.3 * 0.6);
      c.m.rotation.set(t * 0.3 + i, t * 0.4 + i * 2, 0);
    });
  };
}

/* 3. WORK — constellation: one star per project, data pulses along links */
{
  const g = S.work.group, n = P.projects.length;
  const nodes = P.projects.map((p, i) => {
    const a = (i / n) * Math.PI * 2.4, r = 3.2 + (i % 2) * 1.1;
    const pos = new THREE.Vector3(Math.cos(a) * r, (i - n / 2) * 0.75, Math.sin(a) * r * 0.7);
    const c = [C.cyan, C.violet, C.magenta, C.blue][i % 4];
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 24), new THREE.MeshBasicMaterial({ color: c }));
    m.position.copy(pos);
    const halo = glowSprite(c, 1.8, 0.7); m.add(halo);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 24), fresnelMaterial(c, C.white, 2));
    m.add(shell); g.add(m);
    return { m, halo, shell, c, pos, active: 0 };
  });
  const links = [];
  for (let i = 0; i < n; i++) { links.push([i, (i + 1) % n]); if (i % 2 === 0) links.push([i, (i + 3) % n]); }
  const lp = new Float32Array(links.length * 6);
  links.forEach(([a, b], k) => { lp.set([...nodes[a].pos.toArray(), ...nodes[b].pos.toArray()], k * 6); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(lp, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x5aa0ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  g.add(lines);
  const pulses = links.map(([a, b]) => { const s = glowSprite(C.cyan, 0.5, 0.95); g.add(s); return { s, a: nodes[a].pos, b: nodes[b].pos, off: Math.random() }; });
  let hovered = -1;
  addEventListener("site:project", (e) => { hovered = e.detail.index; });
  addEventListener("site:project-leave", (e) => { if (hovered === e.detail.index) hovered = -1; });
  S.work.update = (t, dt) => {
    g.rotation.y = Math.sin(t * 0.15) * 0.35;
    nodes.forEach((nd, i) => {
      nd.active += ((hovered === i ? 1 : 0) - nd.active) * Math.min(1, dt * 6);
      const s = 1 + nd.active * 1.6 + Math.sin(t * 2 + i) * 0.05;
      nd.m.scale.setScalar(s);
      nd.halo.material.opacity = 0.55 + nd.active * 0.45;
      nd.shell.material.uniforms.uBoost.value = 0.7 + nd.active * 1.5;
    });
    lines.material.opacity = 0.3 + (hovered >= 0 ? 0.2 : 0);
    pulses.forEach((p) => { const k = (t * 0.35 + p.off) % 1; p.s.position.lerpVectors(p.a, p.b, k); });
  };
}

/* 4. EXPERIENCE — helix road with a milestone ring per role */
{
  const g = S.experience.group;
  const pts = []; const turns = 2.6, H = 9;
  for (let i = 0; i <= 200; i++) { const k = i / 200, a = k * Math.PI * 2 * turns; pts.push(new THREE.Vector3(Math.cos(a) * 3.2, k * H - H / 2, Math.sin(a) * 3.2)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 400, 0.05, 8, false), new THREE.MeshBasicMaterial({ color: 0x7a5cff, transparent: true, opacity: 0.9 }));
  g.add(tube);
  const ghost = new THREE.Mesh(new THREE.TubeGeometry(curve, 400, 0.22, 12, false), fresnelMaterial(C.violet, C.cyan, 1.6));
  ghost.material.uniforms.uBoost.value = 0.35; g.add(ghost);
  const count = P.experience.length;
  const milestones = P.experience.map((j, i) => {
    const k = 1 - (i + 0.5) / count;                  // newest role at the top
    const p = curve.getPointAt(k), tan = curve.getTangentAt(k);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 12, 48), new THREE.MeshBasicMaterial({ color: i === 0 ? 0x4cc6ff : 0xb9a8ff }));
    ring.position.copy(p); ring.lookAt(p.clone().add(tan)); g.add(ring);
    const dot = glowSprite(i === 0 ? C.cyan : C.violet, i === 0 ? 2.2 : 1.4, 0.9); dot.position.copy(p); g.add(dot);
    return { ring };
  });
  const runner = glowSprite(C.white, 1.1, 1); g.add(runner);
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, H + 2, 8), new THREE.MeshBasicMaterial({ color: 0x2f7bff, transparent: true, opacity: 0.5 }));
  g.add(axis);
  S.experience.update = (t) => {
    g.rotation.y = t * 0.12;
    runner.position.copy(curve.getPointAt((t * 0.06) % 1));
    milestones.forEach((m, i) => m.ring.rotation.z = t * (0.6 + i * 0.1));
  };
}

/* 5. STACK — sphere of tool names */
function buildTagSphere() {
  const g = S.stack.group;
  const groups = P.stack;
  const tags = groups.flatMap((gr, gi) => gr.items.map((name) => ({ name, gi })));
  const palette = ["#8fdcff", "#b9b0ff", "#d6e2ff", "#8fb8ff"];
  const sprites = tags.map((tag, i) => {
    const c = document.createElement("canvas"); const ctx = c.getContext("2d");
    const font = "600 64px 'Geist Mono', ui-monospace, monospace";
    ctx.font = font; const w = Math.ceil(ctx.measureText(tag.name).width) + 48;
    c.width = w; c.height = 104; ctx.font = font;
    ctx.fillStyle = "rgba(10,14,32,0.55)"; ctx.strokeStyle = palette[tag.gi % 4]; ctx.lineWidth = 3;
    const r = 50; ctx.beginPath(); ctx.roundRect(2, 2, w - 4, 100, r); ctx.fill(); ctx.stroke();
    ctx.fillStyle = palette[tag.gi % 4]; ctx.textBaseline = "middle"; ctx.fillText(tag.name, 24, 54);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    const k = i + 0.5, phi = Math.acos(1 - (2 * k) / tags.length), th = Math.PI * (1 + Math.sqrt(5)) * k, R = 4.4;
    s.position.set(Math.cos(th) * Math.sin(phi) * R, Math.cos(phi) * R, Math.sin(th) * Math.sin(phi) * R);
    s.scale.set((w / 104) * 0.42, 0.42, 1);
    return s;
  });
  const holder = new THREE.Group(); sprites.forEach((s) => holder.add(s)); g.add(holder);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(3.6, 18, 12)),
    new THREE.LineBasicMaterial({ color: 0x2f7bff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
  g.add(wire); g.add(glowSprite(C.violet, 9, 0.25));
  S.stack.update = (t) => {
    holder.rotation.y = t * 0.16 + mouse.x * 0.6; holder.rotation.x = mouse.y * 0.3;
    wire.rotation.y = -t * 0.05;
    // fade tags on the far side so the front reads clearly
    const camLocal = holder.worldToLocal(camera.position.clone());
    sprites.forEach((s) => { const d = s.position.dot(camLocal.clone().normalize()) / 4.4; s.material.opacity = 0.25 + Math.max(0, d) * 0.75; });
  };
}
(document.fonts ? document.fonts.ready : Promise.resolve()).then(buildTagSphere);

/* 6. CONTACT — portal with a swirling vortex */
{
  const g = S.contact.group;
  const N = small() ? 2500 : 5000;
  const rad = new Float32Array(N), ang = new Float32Array(N), dep = new Float32Array(N), pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { rad[i] = Math.pow(Math.random(), 0.6) * 6 + 0.3; ang[i] = Math.random() * Math.PI * 2; dep[i] = rand(-0.6, 0.6); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aR", new THREE.BufferAttribute(rad, 1)); geo.setAttribute("aA", new THREE.BufferAttribute(ang, 1)); geo.setAttribute("aD", new THREE.BufferAttribute(dep, 1));
  const vortex = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aR; attribute float aA; attribute float aD; uniform float uT; uniform float uPx; varying float vR;
      void main(){ float a = aA + uT * (2.2 / (aR + 0.4)); vec3 p = vec3(cos(a) * aR, sin(a) * aR, aD - aR * 0.35);
        vR = aR; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (2.2 + 4.0 / (aR + 0.5)) * uPx * (12.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vR; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard;
        vec3 col = mix(vec3(0.62, 0.56, 1.0), vec3(0.34, 0.78, 1.0), smoothstep(0.5, 5.5, vR));
        gl_FragColor = vec4(col, (1.0 - d * 2.0) * 0.9); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  g.add(vortex);
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.06, 16, 260), new THREE.MeshBasicMaterial({ color: 0x4cc6ff }));
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.02, 8, 260), new THREE.MeshBasicMaterial({ color: 0x9a8cff, transparent: true, opacity: 0.7 }));
  g.add(ringA, ringB, glowSprite(C.magenta, 6, 0.6));
  S.contact.update = (t) => { vortex.material.uniforms.uT.value = t; ringB.rotation.z = -t * 0.2; ringA.rotation.x = Math.sin(t * 0.4) * 0.08; ringA.rotation.y = Math.cos(t * 0.3) * 0.08; };
}

/* ---------------- global: stars + warp streaks ---------------- */
const zMin = -(IDS.length - 1) * GAP - 60, zMax = 40;
const stars = (() => {
  const N = small() ? 2500 : 6000, p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) p.set([rand(-90, 90), rand(-55, 55), rand(zMin, zMax)], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.12, color: 0xbfd2ff, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(pts); return pts;
})();
const streaks = (() => {
  const N = small() ? 300 : 700, p = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) { const x = rand(-30, 30), y = rand(-18, 18), z = rand(zMin, zMax), l = rand(2, 6); p.set([x, y, z, x, y, z + l], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const ls = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x8fc4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(ls); return ls;
})();

/* ---------------- scroll → camera flight ---------------- */
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener("pointermove", (e) => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; }, { passive: true });

let centers = [];
function measure() {
  centers = IDS.map((id) => { const el = document.getElementById(id); if (!el) return 0; const r = el.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
}
function targetProgress() {
  const v = scrollY + innerHeight / 2;
  if (v <= centers[0]) return 0;
  for (let i = 0; i < centers.length - 1; i++) if (v < centers[i + 1]) return i + (v - centers[i]) / (centers[i + 1] - centers[i]);
  return centers.length - 1;
}
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

let prog = 0, lastProg = 0, speed = 0;
const camPos = new THREE.Vector3(), look = new THREE.Vector3();
function stationView(i) {
  const s = stations[i], gp = s.group.position;
  const m = small(), dist = s.id === "contact" ? 19 : m ? 17 : 17.5;
  return { pos: new THREE.Vector3(m ? 0 : gp.x * 0.25, gp.y * 0.5 + (m ? 0.6 : 0.4), s.z + dist), look: new THREE.Vector3(m ? 0 : gp.x * 0.25, gp.y * 0.5, s.z) };
}

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small() ? 1.3 : 1.75));
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setSize(innerWidth, innerHeight);
  bloom.strength = small() ? 0.45 : 0.6;
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  layoutStations(); measure();
}
resize();
addEventListener("resize", resize);
addEventListener("load", measure);
new ResizeObserver(measure).observe(document.body);

const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;

  const tp = targetProgress();
  prog += (tp - prog) * (reduceMotion ? 1 : Math.min(1, dt * 3.2));
  speed += (Math.abs(prog - lastProg) / Math.max(dt, 1e-3) - speed) * 0.15; lastProg = prog;
  mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;

  // cinematic: hold near each station, swoop between them
  const i = Math.min(IDS.length - 2, Math.floor(prog)), f = prog - i;
  const e = reduceMotion ? Math.round(f) : smoothstep(0.08, 0.92, f);
  const A = stationView(i), B = stationView(i + 1);
  camPos.lerpVectors(A.pos, B.pos, e); look.lerpVectors(A.look, B.look, e);
  const swoop = Math.sin(e * Math.PI);
  camPos.y += swoop * 2.6; camPos.x += swoop * (i % 2 ? -2 : 2);
  camPos.x += mouse.x * 1.4; camPos.y -= mouse.y * 0.9;
  camera.position.copy(camPos); camera.lookAt(look);
  camera.rotation.z += swoop * 0.06 * (i % 2 ? 1 : -1);
  camera.fov = 45 + swoop * 14; camera.updateProjectionMatrix();

  streaks.material.opacity = Math.min(0.7, speed * 0.9);
  stars.rotation.z = t * 0.003;

  // animate only stations near the camera
  stations.forEach((s, k) => {
    const near = Math.abs(k - prog) < 0.92;   // only the current station and the one being flown to
    s.group.visible = near;
    if (near && !reduceMotion) s.update(t, dt);
    else if (near) s.update(0, dt);
    if (near) { s.group.rotation.x = -mouse.y * 0.12; }
  });

  composer.render();
}
frame();
document.body.classList.add("scene-ready");
dispatchEvent(new Event("scene:ready"));
