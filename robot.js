/* =========================================================================
   RAFIQ Mk II — detailed sci-fi assistant robot (Three.js, built in code).
   Glossy pearl shell + dark metal joints, glass face-screen with live eyes
   drawn on a canvas (blink, look, moods, voice equaliser), chest energy core,
   jointed arms/legs, back thrusters. Walks on two legs, flies on foot jets.

   Public API (window.Robot) — used by assistant.js:
     init(canvas) -> boolean · setMood(name) · gesture(name) · lookAtPoint(x,y)
     clearLook() · setTalking(0..1) · setHover(bool) · setVelocity(vx, vy)
   Moods: idle | curious | think | happy | sleepy | listen
   Gestures: wave | nod | spin | point | bounce
   Uses window.THREE (+ window.THREE_ADDONS.RoomEnvironment) set by scene.js.
   ========================================================================= */
(() => {
  "use strict";
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const MOODS = {
    idle:    { eye: "#67d4ff", eyeH: 1.0,  tilt: 0,     bob: 1.0, glow: 1.0 },
    curious: { eye: "#5fc2ff", eyeH: 1.15, tilt: 0.12,  bob: 1.0, glow: 1.1 },
    think:   { eye: "#a48bff", eyeH: 0.8,  tilt: -0.16, bob: 0.6, glow: 0.9 },
    happy:   { eye: "#7fefff", eyeH: 1.0,  tilt: 0.06,  bob: 1.5, glow: 1.3 },
    sleepy:  { eye: "#4b6fa8", eyeH: 0.2,  tilt: 0.1,   bob: 0.4, glow: 0.45 },
    listen:  { eye: "#8fe6ff", eyeH: 1.2,  tilt: 0.1,   bob: 0.8, glow: 1.2 },
  };

  let THREE, renderer, scene, camera, canvas;
  const parts = {};
  const state = {
    mood: "idle", eyeH: 1, tilt: 0, bob: 1, glow: 1,
    yaw: 0, pitch: 0, mouseX: innerWidth / 2, mouseY: innerHeight / 2,
    look: null, talk: 0, talkTarget: 0,
    gesture: null, gStart: 0, blinkAt: 2, blink: 0, hover: false, running: false,
    vx: 0, vy: 0, walk: 0, fly: 0, phase: 0, face: 0,
  };

  /* ---------------- face screen (eyes drawn live on a canvas) ---------------- */
  const face = { canvas: null, ctx: null, tex: null, last: "" };
  function drawFace() {
    const { ctx } = face, W = 512, H = 200;
    const m = state.hover ? "happy" : state.mood;
    const eyeH = state.eyeH * (1 - Math.sin(state.blink * Math.PI) * 0.92);
    const lx = clamp(state.yaw * 1.4, -1, 1) * 46, ly = clamp(state.pitch * 2, -1, 1) * 22;
    const talkLv = state.talk;
    const key = [m, eyeH.toFixed(2), lx | 0, ly | 0, (talkLv * 10) | 0].join("|");
    if (key === face.last) return;
    face.last = key;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    const col = (MOODS[m] || MOODS.idle).eye;
    ctx.fillStyle = col; ctx.strokeStyle = col;
    ctx.shadowColor = col; ctx.shadowBlur = 26;
    const cx = W / 2 + lx, cy = 92 + ly, gap = 74, ew = 54, eh = Math.max(6, 78 * eyeH);
    for (const side of [-1, 1]) {
      const x = cx + side * gap;
      if (m === "happy") {                                     // ^ ^
        ctx.lineWidth = 14; ctx.lineCap = "round";
        ctx.beginPath(); ctx.arc(x, cy + 14, 26, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      } else if (m === "sleepy") {                             // – –
        ctx.lineWidth = 10; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(x - 24, cy + 6); ctx.lineTo(x + 24, cy + 6); ctx.stroke();
      } else {
        const h = m === "think" && side === 1 ? eh * 0.45 : eh;
        const w = m === "listen" ? ew * 1.1 : ew;
        ctx.beginPath(); ctx.roundRect(x - w / 2, cy - h / 2, w, h, Math.min(w, h) / 2); ctx.fill();
        // highlight glint
        ctx.save(); ctx.shadowBlur = 0; ctx.fillStyle = "rgba(255,255,255,0.75)";
        if (h > 20) { ctx.beginPath(); ctx.ellipse(x + w * 0.18, cy - h * 0.22, 6, 9, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }
    }
    if (m === "think") {                                        // thinking dots
      ctx.shadowBlur = 12;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx + gap + 46 + i * 16, cy - 46 - i * 8, 4 + i, 0, Math.PI * 2); ctx.fill(); }
    }
    if (talkLv > 0.04) {                                        // voice equaliser under the eyes
      ctx.shadowBlur = 14;
      const bars = 9, bw = 9;
      for (let i = 0; i < bars; i++) {
        const k = Math.sin((i / (bars - 1)) * Math.PI);
        const h = 4 + talkLv * 34 * k * (0.55 + 0.45 * Math.abs(Math.sin(performance.now() / 90 + i * 1.7)));
        ctx.beginPath(); ctx.roundRect(cx - (bars * (bw + 5)) / 2 + i * (bw + 5), 168 - h / 2, bw, h, 4); ctx.fill();
      }
    }
    face.tex.needsUpdate = true;
  }

  function glowTexture() {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(140,200,255,0.95)"); grd.addColorStop(0.35, "rgba(70,130,255,0.35)"); grd.addColorStop(1, "rgba(40,80,255,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  /* ---------------- model ---------------- */
  function build() {
    const shell = new THREE.MeshPhysicalMaterial({ color: 0xeef2fb, metalness: 0.15, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.4, sheenColor: new THREE.Color(0x9fc4ff) });
    const metal = new THREE.MeshPhysicalMaterial({ color: 0x1a2032, metalness: 0.9, roughness: 0.28, clearcoat: 0.6 });
    const trim  = new THREE.MeshPhysicalMaterial({ color: 0x8a96b8, metalness: 1, roughness: 0.2 });
    const glow  = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
    const accent = glow(new THREE.Color(0x4fb4ff)); parts.accent = accent;
    const glowTex = glowTexture();
    const S = (r, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
    const Cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 20);
    const Tor = (r, t) => new THREE.TorusGeometry(r, t, 12, 48);

    const root = new THREE.Group(); scene.add(root); parts.root = root;
    const body = new THREE.Group(); root.add(body); parts.body = body;

    /* torso */
    const chest = new THREE.Mesh(S(0.5, 48, 32), shell); chest.scale.set(0.84, 0.98, 0.72); chest.position.y = -0.92; body.add(chest);
    const plate = new THREE.Mesh(new THREE.SphereGeometry(0.505, 48, 24, Math.PI / 2 - 0.62, 1.24, Math.PI / 2 - 0.5, 0.95),
      new THREE.MeshPhysicalMaterial({ color: 0x05070f, metalness: 0.4, roughness: 0.08, clearcoat: 1 }));
    plate.scale.copy(chest.scale); plate.position.copy(chest.position); body.add(plate);
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.085, 32), glow(new THREE.Color(0x9fe2ff)));
    core.position.set(0, -0.86, 0.368); body.add(core); parts.core = core;
    const coreRing = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.135, 48), accent);
    coreRing.position.set(0, -0.86, 0.366); body.add(coreRing); parts.coreRing = coreRing;
    const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    coreGlow.scale.setScalar(0.7); coreGlow.position.set(0, -0.86, 0.4); body.add(coreGlow); parts.coreGlow = coreGlow;
    // collar + waist rings, side vents
    const collar = new THREE.Mesh(Tor(0.2, 0.035), metal); collar.rotation.x = Math.PI / 2; collar.position.y = -0.47; body.add(collar);
    const waist = new THREE.Mesh(Tor(0.33, 0.03), metal); waist.rotation.x = Math.PI / 2; waist.position.y = -1.28; body.add(waist);
    const waistGlow = new THREE.Mesh(Tor(0.335, 0.008), accent); waistGlow.rotation.x = Math.PI / 2; waistGlow.position.y = -1.24; body.add(waistGlow);
    [-1, 1].forEach((s) => {
      for (let k = 0; k < 3; k++) {
        const v = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.16), metal);
        v.position.set(s * 0.41, -0.86 - k * 0.08, -0.02); body.add(v);
      }
    });
    // backpack with two thrusters
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.16, 2, 2, 2), metal); pack.position.set(0, -0.86, -0.36); body.add(pack);
    [-1, 1].forEach((s) => {
      const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.1, 16), trim); noz.position.set(s * 0.12, -1.1, -0.38); body.add(noz);
      const flame = new THREE.Mesh(S(0.045, 12, 8), glow(new THREE.Color(0x7cc8ff))); flame.position.set(s * 0.12, -1.16, -0.38); body.add(flame);
    });

    /* neck */
    const neck = new THREE.Group(); neck.position.y = -0.4; body.add(neck);
    [0, 0.07].forEach((y, i) => { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.1 - i * 0.015, 0.12 - i * 0.015, 0.05, 24), metal); n.position.y = y; neck.add(n); });
    const neckGlow = new THREE.Mesh(Tor(0.11, 0.008), accent); neckGlow.rotation.x = Math.PI / 2; neckGlow.position.y = 0.035; neck.add(neckGlow);

    /* head */
    const head = new THREE.Group(); head.position.y = -0.02; body.add(head); parts.head = head;
    const skull = new THREE.Mesh(S(0.62, 64, 48), shell); skull.scale.set(1.08, 0.88, 0.96); skull.position.y = 0.2; head.add(skull);
    const crown = new THREE.Mesh(Tor(0.6, 0.028), metal); crown.scale.set(1.08, 0.96, 1); crown.rotation.x = Math.PI / 2 - 0.15; crown.position.set(0, 0.42, -0.04); head.add(crown);
    const crownLight = new THREE.Mesh(S(0.04, 16, 12), glow(new THREE.Color(0x7fd0ff))); crownLight.position.set(0, 0.74, 0.12); head.add(crownLight); parts.tip = crownLight;
    // face screen: dark glass whose emissive map is the live eyes canvas
    face.canvas = document.createElement("canvas"); face.canvas.width = 512; face.canvas.height = 200;
    face.ctx = face.canvas.getContext("2d");
    face.tex = new THREE.CanvasTexture(face.canvas); face.tex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.SphereGeometry(0.632, 64, 32, Math.PI / 2 - 0.92, 1.84, Math.PI / 2 - 0.5, 1.02),
      new THREE.MeshPhysicalMaterial({ color: 0x03050b, metalness: 0.3, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02,
        emissive: 0xffffff, emissiveMap: face.tex, emissiveIntensity: 1.6 }));
    screen.scale.copy(skull.scale); screen.position.copy(skull.position); head.add(screen);
    const bezel = new THREE.Mesh(new THREE.SphereGeometry(0.636, 64, 4, Math.PI / 2 - 0.96, 1.92, Math.PI / 2 - 0.54, 0.04), metal);
    bezel.scale.copy(skull.scale); bezel.position.copy(skull.position); head.add(bezel);
    const bezel2 = bezel.clone(); bezel2.geometry = new THREE.SphereGeometry(0.636, 64, 4, Math.PI / 2 - 0.96, 1.92, Math.PI / 2 + 0.5, 0.04); head.add(bezel2);
    // ear modules with glow rings and swept fins
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 32), metal); ear.rotation.z = Math.PI / 2; ear.position.set(s * 0.66, 0.2, 0); head.add(ear);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 32), shell); cap.rotation.z = Math.PI / 2; cap.position.set(s * 0.72, 0.2, 0); head.add(cap);
      const ring = new THREE.Mesh(Tor(0.12, 0.012), accent); ring.rotation.y = Math.PI / 2; ring.position.set(s * 0.715, 0.2, 0); head.add(ring);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.08), trim); fin.position.set(s * 0.68, 0.43, -0.08); fin.rotation.set(-0.5, 0, s * -0.2); head.add(fin);
      const finTip = new THREE.Mesh(S(0.025, 12, 8), glow(new THREE.Color(0x7fd0ff))); finTip.position.set(s * 0.7, 0.58, -0.17); head.add(finTip);
    });

    /* arms: shoulder pivot -> upper arm -> elbow pivot -> forearm -> hand */
    parts.arms = [-1, 1].map((s) => {
      const pivot = new THREE.Group(); pivot.position.set(s * 0.47, -0.66, 0); body.add(pivot);
      const shoulder = new THREE.Mesh(S(0.105), metal); pivot.add(shoulder);
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), shell); pad.position.y = 0.02; pad.rotation.z = s * -0.4; pivot.add(pad);
      const upper = new THREE.Mesh(Cap(0.065, 0.16), shell); upper.position.set(s * 0.03, -0.15, 0); pivot.add(upper);
      const elbow = new THREE.Group(); elbow.position.set(s * 0.05, -0.28, 0); pivot.add(elbow);
      elbow.add(new THREE.Mesh(S(0.06), metal));
      const fore = new THREE.Mesh(Cap(0.06, 0.14), shell); fore.position.y = -0.12; elbow.add(fore);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.12, 0.012), accent); stripe.position.set(s * 0.055, -0.12, 0.02); elbow.add(stripe);
      const wrist = new THREE.Mesh(Tor(0.058, 0.01), accent); wrist.rotation.x = Math.PI / 2; wrist.position.y = -0.22; elbow.add(wrist);
      const hand = new THREE.Mesh(S(0.07, 24, 16), metal); hand.scale.set(0.9, 1.1, 0.75); hand.position.y = -0.29; elbow.add(hand);
      const thumb = new THREE.Mesh(Cap(0.022, 0.04), metal); thumb.position.set(s * -0.05, -0.27, 0.04); thumb.rotation.z = s * 0.6; elbow.add(thumb);
      pivot.rotation.z = s * 0.12;
      return { pivot, elbow, side: s };
    });

    /* hips + legs: hip pivot -> thigh -> knee -> shin -> foot (+ thruster) */
    const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.1, 24), metal); hip.position.y = -1.4; body.add(hip);
    parts.legs = [-1, 1].map((s) => {
      const pivot = new THREE.Group(); pivot.position.set(s * 0.15, -1.44, 0); body.add(pivot);
      const thigh = new THREE.Mesh(Cap(0.07, 0.1), shell); thigh.position.y = -0.1; pivot.add(thigh);
      const knee = new THREE.Mesh(S(0.058), metal); knee.position.y = -0.22; pivot.add(knee);
      const kneeRing = new THREE.Mesh(Tor(0.062, 0.009), accent); kneeRing.rotation.x = Math.PI / 2; kneeRing.position.y = -0.22; pivot.add(kneeRing);
      const shin = new THREE.Mesh(Cap(0.062, 0.1), shell); shin.position.y = -0.33; pivot.add(shin);
      const foot = new THREE.Mesh(S(0.11, 32, 16), shell); foot.scale.set(1, 0.5, 1.5); foot.position.set(0, -0.45, 0.05); pivot.add(foot);
      const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 24), metal); sole.scale.set(1, 1, 1.4); sole.position.set(0, -0.5, 0.05); pivot.add(sole);
      const soleGlow = new THREE.Mesh(Tor(0.07, 0.008), accent); soleGlow.rotation.x = Math.PI / 2; soleGlow.position.set(0, -0.512, 0.05); pivot.add(soleGlow);
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 20, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x7cc8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      jet.rotation.x = Math.PI; jet.position.set(0, -0.7, 0.05); pivot.add(jet);
      const jetGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      jetGlow.scale.set(0.42, 0.6, 1); jetGlow.position.set(0, -0.66, 0.05); pivot.add(jetGlow);
      return { pivot, side: s, jet, jetGlow };
    });

    // floor glow (echoes the page) — stays on the ground
    const pool = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    pool.scale.set(1.5, 0.32, 1); pool.position.y = -1.96; scene.add(pool); parts.pool = pool;

    // lights: key + blue/violet rims for that sci-fi edge
    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x0a0f24, 0.7));
    const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-2, 3, 4); scene.add(key);
    const rim = new THREE.PointLight(0x3d7bff, 14, 8); rim.position.set(2.2, 0.8, -1.6); scene.add(rim);
    const rim2 = new THREE.PointLight(0xb05cff, 9, 8); rim2.position.set(-2.2, -0.4, -1.4); scene.add(rim2);
    parts.underLight = new THREE.PointLight(0x4fa3ff, 2.5, 3); parts.underLight.position.set(0, -1.5, 0.5); scene.add(parts.underLight);
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  function gestureOffset(now) {
    const g = state.gesture; if (!g) return null;
    const t = (now - state.gStart) / 1000;
    const D = { wave: 1.8, nod: 0.9, spin: 1.2, point: 2.2, bounce: 0.7 }[g];
    if (t > D) { state.gesture = null; return null; }
    const k = t / D, env = Math.sin(Math.PI * k);
    switch (g) {
      case "wave":   return { armR: -2.5 * Math.min(1, t * 4) * (1 - Math.max(0, (k - 0.8) * 5)), elbowR: -0.9 * env, armRWiggle: Math.sin(t * 14) * 0.3 * env };
      case "nod":    return { pitch: Math.sin(t * 14) * 0.18 * env };
      case "spin":   return { spin: (1 - Math.cos(Math.PI * k)) * Math.PI };
      case "point":  return { armL: 1.6 * env };
      case "bounce": return { lift: Math.sin(Math.PI * k) * 0.22 };
    }
    return null;
  }

  let last = performance.now();
  function frame(now) {
    if (!state.running) return;
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    const m = MOODS[state.mood] || MOODS.idle;
    const k = 1 - Math.pow(0.001, dt);

    state.eyeH = lerp(state.eyeH, m.eyeH, k);
    state.tilt = lerp(state.tilt, m.tilt, k * 0.6);
    state.bob = lerp(state.bob, m.bob, k * 0.5);
    state.glow = lerp(state.glow, m.glow, k * 0.6);
    state.talk = lerp(state.talk, state.talkTarget, Math.min(1, dt * 18));

    // look target: explicit point, else the pointer
    const r = canvas.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.35;
    const tx = state.look ? state.look[0] : state.mouseX, ty = state.look ? state.look[1] : state.mouseY;
    state.yaw = lerp(state.yaw, clamp((tx - cx) / (innerWidth * 0.45), -1, 1) * 0.75, k * 0.5);
    state.pitch = lerp(state.pitch, clamp((ty - cy) / (innerHeight * 0.5), -1, 1) * 0.38, k * 0.5);

    const g = gestureOffset(now) || {};

    // locomotion: mostly-vertical = fly on foot jets, otherwise walk
    const speed = Math.abs(state.vx), vspeed = Math.abs(state.vy);
    const flying = vspeed > 18 && vspeed > speed * 0.6;
    state.fly = lerp(state.fly, flying ? 1 : 0, Math.min(1, dt * (flying ? 6 : 3)));
    state.walk = lerp(state.walk, speed > 4 && !flying ? 1 : 0, Math.min(1, dt * 8));
    if (!reduceMotion) state.phase += (speed * dt) / 46;
    const dir = Math.sign(state.vx) || Math.sign(state.face) || 0;
    state.face = lerp(state.face, speed > 4 && !flying ? dir * 1.15 : 0, Math.min(1, dt * 6));
    const stepSin = Math.sin(state.phase), w = state.walk * (1 - state.fly), f = state.fly;

    const breathe = reduceMotion ? 0 : Math.sin(t * 1.6) * 0.018 * state.bob;
    const hover = reduceMotion ? 0 : Math.sin(t * 5) * 0.03 * f;
    parts.root.position.y = breathe + Math.abs(stepSin) * 0.07 * w + hover + (g.lift || 0);
    parts.body.rotation.y = state.face + state.yaw * 0.3 * (1 - w) + (g.spin || 0);
    parts.body.rotation.z = stepSin * 0.04 * w - clamp(state.vx / 900, -0.3, 0.3) * f;
    parts.body.rotation.x = clamp(state.vy / 1400, -0.18, 0.18) * f;
    parts.head.rotation.y = state.yaw * 0.65 * (1 - w * 0.7);
    parts.head.rotation.x = state.pitch + (g.pitch || 0);
    parts.head.rotation.z = state.tilt + (reduceMotion ? 0 : Math.sin(t * 0.7) * 0.02);

    // blink every few seconds, then repaint the face screen
    if (t > state.blinkAt) { state.blink = 1; state.blinkAt = t + 2.5 + Math.random() * 3.5; }
    state.blink = Math.max(0, state.blink - dt * 7);
    drawFace();

    // chest core breathes; brighter while talking
    const pulse = 0.6 + 0.4 * Math.sin(t * 2.2);
    parts.core.scale.setScalar(0.9 + state.talk * 0.5 + pulse * 0.1);
    parts.coreRing.scale.setScalar(1 + state.talk * 0.3);
    parts.coreGlow.material.opacity = (0.5 + pulse * 0.3 + state.talk * 0.4) * state.glow;
    parts.accent.color.setRGB(0.31 * state.glow, 0.7 * state.glow, 1.0 * state.glow);
    parts.tip.scale.setScalar(0.85 + 0.35 * Math.abs(Math.sin(t * (state.mood === "think" ? 9 : 2.4))));

    // arms: walk swing, gestures, elbow bend
    const [L, R] = parts.arms;
    const sway = reduceMotion ? 0 : Math.sin(t * 1.6 + 0.6) * 0.05;
    L.pivot.rotation.z = lerp(L.pivot.rotation.z, -0.12 - sway + (g.armL ? -g.armL * 0.2 : 0), k);
    L.pivot.rotation.x = lerp(L.pivot.rotation.x, g.armL ? -g.armL : stepSin * 0.55 * w, Math.min(1, k * 2));
    R.pivot.rotation.x = lerp(R.pivot.rotation.x, g.armR ? 0 : -stepSin * 0.55 * w, Math.min(1, k * 2));
    R.pivot.rotation.z = lerp(R.pivot.rotation.z, 0.12 + sway + (g.armR ? -g.armR : 0) + (g.armRWiggle || 0), Math.min(1, k * 2));
    L.elbow.rotation.x = lerp(L.elbow.rotation.x, -0.25 - 0.35 * w, k);
    R.elbow.rotation.x = lerp(R.elbow.rotation.x, -0.25 - 0.35 * w, k);
    R.elbow.rotation.z = lerp(R.elbow.rotation.z, g.elbowR || 0, Math.min(1, k * 2));

    // legs: alternate while walking, tuck back while flying; jets flicker
    const [LL, LR] = parts.legs;
    const dangle = reduceMotion ? 0 : Math.sin(t * 3) * 0.06 * f;
    LL.pivot.rotation.x = -stepSin * 0.62 * w + (0.22 + dangle) * f;
    LR.pivot.rotation.x = stepSin * 0.62 * w + (0.22 - dangle) * f;
    LL.pivot.position.y = -1.44 + Math.max(0, stepSin) * 0.05 * w;
    LR.pivot.position.y = -1.44 + Math.max(0, -stepSin) * 0.05 * w;
    for (const leg of parts.legs) {
      const flick = 0.75 + 0.25 * Math.sin(t * 40 + leg.side * 2) + 0.1 * Math.random();
      leg.jet.material.opacity = 0.85 * f;
      leg.jet.scale.set(1, 0.6 + 0.6 * flick * f, 1);
      leg.jetGlow.material.opacity = 0.9 * f;
      leg.jet.visible = leg.jetGlow.visible = f > 0.02;
    }

    const lift = parts.root.position.y;
    parts.pool.scale.set(1.5 - lift * 1.5, 0.32 - lift * 0.3, 1);
    parts.pool.material.opacity = (0.5 + 0.3 * state.glow - lift) * (1 - f * 0.85);
    parts.underLight.intensity = 1.5 + 1.5 * state.glow;

    renderer.render(scene, camera);
  }

  const Robot = {
    ready: false,
    init(el) {
      THREE = window.THREE;
      if (!THREE) return false;
      try {
        canvas = el;
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
      } catch (e) { return false; }
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      scene = new THREE.Scene();
      const RoomEnv = window.THREE_ADDONS && window.THREE_ADDONS.RoomEnvironment;
      if (RoomEnv) scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnv(), 0.04).texture;
      camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
      camera.position.set(0, -0.45, 7.0);
      camera.lookAt(0, -0.48, 0);
      build();
      resize();
      addEventListener("resize", resize);
      addEventListener("pointermove", (e) => { state.mouseX = e.clientX; state.mouseY = e.clientY; }, { passive: true });
      state.running = true;
      requestAnimationFrame(frame);
      this.ready = true;
      return true;
    },
    setMood(name) { if (MOODS[name]) state.mood = name; },
    get mood() { return state.mood; },
    gesture(name) { if (reduceMotion && name !== "nod") return; state.gesture = name; state.gStart = performance.now(); },
    lookAtPoint(x, y) { state.look = [x, y]; },
    clearLook() { state.look = null; },
    setTalking(level) { state.talkTarget = clamp(level, 0, 1); },
    setHover(on) { state.hover = !!on; },
    setVelocity(vx, vy = 0) { state.vx = vx; state.vy = vy; },
  };
  window.Robot = Robot;
})();
