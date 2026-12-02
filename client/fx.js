/* KÜRSÜ — ses efektleri (WebAudio, dosyasız) ve Three.js 3D sahneler (sinematik seçim gecesi, 3D meclis). */
(function () {
'use strict';
// ================= SES =================
const FX = window.FX = {
  on: (() => { try { return localStorage.getItem('kursu_snd') !== '0'; } catch { return true; } })(),
  ctx: null,
  a() { if (!this.on) return null; try { this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; } catch { return null; } },
  tone(f, d, type, v, delay) {
    const c = this.a(); if (!c) return; const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.08, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.05);
  },
  noise(d, v, f) {
    const c = this.a(); if (!c) return; const n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = c.createBufferSource(); s.buffer = b; const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f || 800;
    const g = c.createGain(); g.gain.value = v || 0.15; s.connect(fl); fl.connect(g); g.connect(c.destination); s.start();
  },
  tick() { this.tone(1700 + Math.random() * 300, 0.035, 'square', 0.02); },
  gavel() { this.noise(0.16, 0.5, 450); this.tone(105, 0.25, 'sine', 0.18); setTimeout(() => { this.noise(0.14, 0.4, 450); this.tone(95, 0.22, 'sine', 0.14); }, 230); },
  chime() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.55, 'sine', 0.055, i * 0.09)); },
  notify() { this.tone(880, 0.12, 'sine', 0.06); this.tone(1320, 0.16, 'sine', 0.05, 0.1); },
  whoosh() { this.noise(0.7, 0.1, 1400); },
  toggle() { this.on = !this.on; try { localStorage.setItem('kursu_snd', this.on ? '1' : '0'); } catch {} if (this.on) this.chime(); },
};
document.addEventListener('pointerdown', () => FX.a(), { once: true });
document.querySelectorAll('[data-snd]').forEach(b => { b.textContent = FX.on ? '🔊' : '🔇'; });

// ================= 3D =================
let threeP = null;
function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  if (threeP) return threeP;
  threeP = new Promise(res => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.onload = () => res(window.THREE || null); s.onerror = () => res(null);
    document.head.appendChild(s); setTimeout(() => res(window.THREE || null), 9000);
  });
  return threeP;
}
function hasWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch { return false; } }
const REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function shapesFrom(T, d, W, H) {
  const out = [];
  for (const m of d.matchAll(/M([^MZ]+)Z/g)) {
    const pts = m[1].split('L').map(p => p.split(',').map(Number)).filter(p => p.length === 2 && isFinite(p[0]));
    if (pts.length < 3) continue;
    out.push(new T.Shape(pts.map(([x, y]) => new T.Vector2(x - W / 2, H / 2 - y))));
  }
  return out;
}
function makeRenderer(T, el) {
  const w = el.clientWidth || 600, h = el.clientHeight || 300;
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setSize(w, h, false);
  return r;
}

const FX3D = window.FX3D = {
  // Sinematik seçim gecesi: il il yükselen 3D Türkiye haritası
  async night(el, MAP) {
    if (!hasWebGL()) return null;
    const T = await loadThree(); if (!T) return null;
    el.hidden = false; el.innerHTML = '';
    const renderer = makeRenderer(T, el); el.appendChild(renderer.domElement);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(36, (el.clientWidth || 600) / (el.clientHeight || 300), 1, 6000);
    scene.add(new T.AmbientLight(0xffffff, 0.55));
    const sun = new T.DirectionalLight(0xfff1d6, 0.95); sun.position.set(-300, -500, 900); scene.add(sun);
    const rim = new T.DirectionalLight(0x5b8cff, 0.35); rim.position.set(500, 600, 300); scene.add(rim);
    const group = new T.Group(); scene.add(group);
    const meshes = MAP.provs.map(p => {
      const geo = new T.ExtrudeGeometry(shapesFrom(T, p.d, MAP.w, MAP.h), { depth: 4, bevelEnabled: false });
      const mat = new T.MeshStandardMaterial({ color: 0x262b37, roughness: 0.55, metalness: 0.15 });
      const m = new T.Mesh(geo, mat); group.add(m);
      return { m, target: 1, cur: 1 };
    });
    const t0 = performance.now(); let alive = true;
    const loop = () => {
      if (!alive) return;
      const t = (performance.now() - t0) / 1000;
      const k = REDUCE ? 1 : Math.min(1, t / 4);
      camera.position.set(REDUCE ? 0 : Math.sin(t * 0.12) * 120, -900 + 360 * k, 1150 - 200 * k);
      camera.lookAt(0, 10, 0);
      for (const o of meshes) { o.cur += (o.target - o.cur) * 0.07; o.m.scale.z = o.cur; }
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    };
    loop();
    const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (w && h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } });
    ro.observe(el);
    return {
      set(i, color, share) { const o = meshes[i]; if (!o) return; o.m.material.color.set(color); o.target = 2 + Math.max(0, share) * 16; },
      dispose() { alive = false; ro.disconnect(); meshes.forEach(o => { o.m.geometry.dispose(); o.m.material.dispose(); }); renderer.dispose(); el.innerHTML = ''; el.hidden = true; },
    };
  },

  // 3D meclis: 600 sandalye, yavaşça dönen kamera
  hemiState: null,
  async hemi(slot, data, key) {
    if (!slot || !hasWebGL()) return false;
    const T = await loadThree(); if (!T || !slot.isConnected) return false;
    let s = this.hemiState;
    if (s && s.key === key) { slot.appendChild(s.renderer.domElement); s.el = slot; s.resize(); return true; }
    if (s) s.dispose();
    const renderer = makeRenderer(T, slot); slot.appendChild(renderer.domElement);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(34, (slot.clientWidth || 400) / (slot.clientHeight || 210), 0.1, 100);
    scene.add(new T.AmbientLight(0xffffff, 0.6));
    const dl = new T.DirectionalLight(0xffffff, 0.8); dl.position.set(2, 6, 5); scene.add(dl);
    const geo = new T.CylinderGeometry(0.075, 0.075, 0.07, 10);
    const mat = new T.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 });
    const inst = new T.InstancedMesh(geo, mat, data.pts.length);
    const m4 = new T.Matrix4(), col = new T.Color();
    data.pts.forEach((p, i) => {
      const row = p.row || 0;
      m4.makeTranslation(p.x * 4, row * 0.09 + 0.05, -p.y * 4 + 2);
      inst.setMatrixAt(i, m4);
      col.set(data.cols[i] || '#2a2f3b'); inst.setColorAt(i, col);
    });
    inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    scene.add(inst);
    const t0 = performance.now();
    const st = { key, renderer, el: slot, alive: true };
    st.resize = () => { const w = st.el.clientWidth, h = st.el.clientHeight; if (w && h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } };
    const loop = () => {
      if (!st.alive) return;
      if (st.el.isConnected) {
        const t = (performance.now() - t0) / 1000;
        const a = REDUCE ? 0 : Math.sin(t * 0.25) * 0.35;
        camera.position.set(Math.sin(a) * 6.4, 3.1, 2.4 + Math.cos(a) * 6.4); camera.lookAt(0, 0.1, 0.4);
        renderer.render(scene, camera);
      }
      requestAnimationFrame(loop);
    };
    st.dispose = () => { st.alive = false; geo.dispose(); mat.dispose(); renderer.dispose(); };
    this.hemiState = st; st.resize(); loop();
    return true;
  },
};
})();
