// Real 3D bouquet: roses and peonies petal by petal, baby's breath, eucalyptus, paper wrap and a satin bow.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp01 = x => Math.max(0, Math.min(1, x));
const easeOutCubic = x => 1 - Math.pow(1 - x, 3);
const easeOutBack = x => { const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const Y = new THREE.Vector3(0, 1, 0);

const ROSE_PALS = [
  { base: '#d81b60', inner: '#8e0038', tip: '#ff6f9f' },   // hot pink
  { base: '#e94f86', inner: '#b01656', tip: '#ff9cbf' },   // pink
  { base: '#f07aa3', inner: '#d03d72', tip: '#ffc1d6' },   // blush
  { base: '#e94f86', inner: '#b01656', tip: '#ff9cbf' },
  { base: '#ead3d9', inner: '#d9a9b6', tip: '#fbf6f6' },   // white
];
const TULIP_PALS = [
  { base: '#f4a3bf', inner: '#d86f95', tip: '#ffe4ee' },   // pale pink
  { base: '#ee7fa6', inner: '#c9467a', tip: '#ffc9dc' },   // pink
  { base: '#f6ecef', inner: '#e6cbd4', tip: '#ffffff' },   // white
  { base: '#f9c9d8', inner: '#eb9ab6', tip: '#fff6f9' },   // blush
];
const PEONY_PALS = [
  { base: '#e8457f', inner: '#b8185a', tip: '#ff9ec0' },
  { base: '#f07aa3', inner: '#d4497c', tip: '#ffc8da' },
  { base: '#efd9de', inner: '#e0afbd', tip: '#fbf7f7' },
];

function petalGeo({ cup, curl, ruffle, base, inner, tip, seed, wide = 1, roll = 0 }) {
  const g = new THREE.PlaneGeometry(1, 1, 8, 10);
  const p = g.attributes.position, cols = [];
  const cb = new THREE.Color(inner), cm = new THREE.Color(base), ct = new THREE.Color(tip), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5;
    const prof = Math.pow(Math.sin(Math.PI * (0.1 + 0.82 * v)), 0.65) * Math.min(1, 0.3 + 1.7 * v) * wide;
    const x = u * prof * 0.5, y = v;
    const z = -cup * u * u * prof * 0.22 * (0.4 + v) + curl * Math.pow(v, 3) * 0.45 + ruffle * Math.sin(u * 7 + seed + v * 3) * v * v * 0.05 + roll * Math.pow(Math.abs(u), 3) * Math.pow(v, 1.5) * 0.3;
    p.setXYZ(i, x, y, z);
    c.copy(cb).lerp(cm, clamp01(v * 2)).lerp(ct, clamp01(Math.pow(v, 1.4) * 1.1 + Math.abs(u) * 0.15));
    c.multiplyScalar((0.5 + 0.5 * Math.min(1, v / 0.45)) * (1 - 0.07 * Math.pow(Math.abs(Math.sin(u * 9 + seed)), 10)));
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return g;
}
function leafGeo(round, c1, c2) {
  const g = new THREE.PlaneGeometry(1, 1, 4, 8);
  const p = g.attributes.position, cols = [], a = new THREE.Color(c1), b = new THREE.Color(c2), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5;
    const prof = Math.pow(Math.sin(Math.PI * v), round ? 0.5 : 0.85) * (round ? 1 : 0.55);
    p.setXYZ(i, u * prof * 0.5, v, -Math.abs(u) * prof * 0.12 + v * v * 0.08);
    c.copy(a).lerp(b, v * 0.8 + Math.abs(u) * 0.2); if (Math.abs(u) < 0.12 && !round) c.multiplyScalar(0.8);
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return g;
}

export function createFlowerStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  const key = new THREE.DirectionalLight(0xfff0e6, 1.9); key.position.set(-1, 2, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc4da, 1.2); rim.position.set(2, 1, -2); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4a3038, 0.5));
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 10000);
  let W = 1, H = 1;

  const petalMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffd6e4') });
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#4f8a52', roughness: 0.6 });
  const calyxMat = new THREE.MeshStandardMaterial({ color: '#3f7444', roughness: 0.6 });
  const breathMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, emissive: '#3a2a30' });
  const ribbonMat = new THREE.MeshPhysicalMaterial({ color: pick(['#e0457a', '#f7e6ea', '#f3a5bf']), roughness: 0.32, sheen: 1, sheenColor: new THREE.Color('#ffc2d6'), clearcoat: 0.4, side: THREE.DoubleSide });

  let current = null;
  const falling = [];

  function resize(w, h) {
    W = w; H = h; renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const d = (h / 2) / Math.tan(THREE.MathUtils.degToRad(15));
    camera.position.set(0, 0, d); camera.near = d * 0.2; camera.far = d * 3; camera.updateProjectionMatrix();
  }

  function makeHead(type) {
    const head = new THREE.Group(), petals = [], geos = [];
    let R, N, pal, opts;
    if (type === 'peony') { R = rnd(0.1, 0.125); N = Math.round(rnd(34, 42)); pal = pick(PEONY_PALS); }
    else if (type === 'spray') { R = rnd(0.05, 0.06); N = 12; pal = pick(ROSE_PALS); }
    else if (type === 'tulip') { R = rnd(0.078, 0.092); N = 6; pal = pick(TULIP_PALS); }
    else if (type === 'ranunculus') { R = rnd(0.07, 0.085); N = 48; pal = pick([ROSE_PALS[2], ROSE_PALS[4], PEONY_PALS[1]]); }
    else { R = rnd(0.075, 0.095); N = Math.round(rnd(20, 26)); pal = pick(ROSE_PALS); }
    for (let k = 0; k < 4; k++) {
      opts = type === 'tulip'
        ? { cup: 1.9, curl: 0.04 + k * 0.03, ruffle: 0, wide: 1.2, seed: k + Math.random() * 6 }
        : type === 'peony'
        ? { cup: 1.4 - k * 0.2, curl: 0.05 + k * 0.08, ruffle: 1.2, wide: 1.35, seed: k * 2.1 + Math.random() * 6 }
        : type === 'ranunculus'
          ? { cup: 2.0, curl: 0, ruffle: 0.1, wide: 1.3, seed: k * 3 + Math.random() * 6 }
          : { cup: 1.2 - k * 0.18, curl: 0.12 + k * 0.26, ruffle: 0.35, wide: 1.05, roll: k >= 2 ? 0.9 + (k - 2) * 0.6 : 0, seed: k * 3 + Math.random() * 6 };
      geos.push(petalGeo({ ...opts, base: pal.base, inner: pal.inner, tip: k ? pal.tip : pal.base }));
    }
    const openMul = type === 'spray' ? 0.55 : 1;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      if (type === 'tulip') {
        const pivot = new THREE.Group(); pivot.rotation.y = i * Math.PI / 3 + rnd(-0.06, 0.06);
        const hold = new THREE.Group(); hold.position.z = R * 0.06; pivot.add(hold);
        const inner = i % 2 === 1;
        const m = new THREE.Mesh(geos[inner ? 0 : 2], petalMat);
        const s = R * (inner ? 1.45 : 1.6);
        m.scale.set(s * 0.78, s, s); m.userData.petal = true;
        hold.add(m); head.add(pivot);
        petals.push({ hold, closed: 0.02, open: (inner ? 0.14 : 0.3) + rnd(-0.04, 0.06), d: inner ? 0.3 : 0 });
        continue;
      }
      const pivot = new THREE.Group(); pivot.rotation.y = type === 'ranunculus' ? (i % 8) * Math.PI / 4 + Math.floor(i / 8) * 0.4 : i * 2.39996 + rnd(-0.1, 0.1);
      const hold = new THREE.Group(); hold.position.z = R * (0.03 + (type === 'peony' ? 0.3 : 0.22) * t); pivot.add(hold);
      const m = new THREE.Mesh(geos[Math.min(3, Math.floor(t * 4))], petalMat);
      const s = R * (0.45 + 0.7 * t) * rnd(0.92, 1.08);
      m.scale.set(s * (0.85 + 0.5 * t), s, s); m.userData.petal = true;
      hold.add(m); head.add(pivot);
      const open = type === 'peony' ? 0.15 + 1.05 * Math.pow(t, 2.2) : type === 'ranunculus' ? 0.05 + 0.8 * Math.pow(t, 1.5) : 0.1 + 1.25 * Math.pow(t, 1.4);
      petals.push({ hold, closed: 0.04 + 0.12 * t, open: open * openMul + rnd(-0.05, 0.05), d: (1 - t) * 0.45 });
    }
    const calyx = new THREE.Mesh(new THREE.SphereGeometry(R * 0.2, 10, 8), calyxMat);
    calyx.scale.y = 0.7; calyx.position.y = -R * 0.03; head.add(calyx);
    return { head, petals, R, geos: [...geos, calyx.geometry] };
  }

  function makeBreath() {
    const g = new THREE.Group(), n = 70;
    const sph = new THREE.SphereGeometry(0.0065, 6, 4);
    const inst = new THREE.InstancedMesh(sph, breathMat, n);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.075;
      p.set(Math.cos(a) * r, rnd(0, 0.03) + (0.075 - r) * 0.4, Math.sin(a) * r);
      const k = rnd(0.7, 1.3); s.set(k, k, k); M.compose(p, q, s); inst.setMatrixAt(i, M);
    }
    g.add(inst);
    return { head: g, petals: [], R: 0.06, geos: [sph] };
  }

  const floretGeo = (() => {
    const parts = [];
    for (let k = 0; k < 4; k++) { const c = new THREE.CircleGeometry(0.5, 12); c.scale(0.9, 1.1, 1); c.translate(0, 0.55, 0); c.rotateZ(k * Math.PI / 2 + 0.4); parts.push(c); }
    const g = mergeGeometries(parts); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, (x * x + y * y) * 0.12); }
    g.computeVertexNormals(); return g;
  })();
  const floretMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.65 });
  const HYD = ['#fbeff3', '#f7d3df', '#f2b8cb', '#ffffff', '#eec3d6', '#f9dbe5'];
  function makeHydrangea() {
    const g = new THREE.Group(), n = 70, R = rnd(0.1, 0.12);
    const inst = new THREE.InstancedMesh(floretGeo, floretMat, n);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), nrm = new THREE.Vector3(), col = new THREE.Color();
    const tint = Math.random();
    for (let i = 0; i < n; i++) {
      const yy = 1 - (i + 0.5) / n * 0.75, rr = Math.sqrt(1 - yy * yy), a = i * 2.39996;
      nrm.set(Math.cos(a) * rr, yy, Math.sin(a) * rr);
      p.copy(nrm).multiplyScalar(R * rnd(0.92, 1.03)); p.y -= R * 0.55;
      q.setFromUnitVectors(Z, nrm); const twist = new THREE.Quaternion().setFromAxisAngle(nrm, Math.random() * 6.28); q.premultiply(twist);
      const k = R * rnd(0.17, 0.23); s.set(k, k, k); M.compose(p, q, s); inst.setMatrixAt(i, M);
      inst.setColorAt(i, col.set(tint < 0.5 ? pick(HYD) : pick(HYD.slice(0, 4))));
    }
    g.add(inst);
    return { head: g, petals: [], R, geos: [] };
  }
  function makeFlap(color, seed) {
    const g = new THREE.PlaneGeometry(1, 1, 12, 12), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2, v = p.getY(i) + 0.5;
      const w = 0.25 + 0.75 * Math.sqrt(v);
      p.setXYZ(i, u * w * 0.5, v + Math.pow(v, 4) * 0.05 * Math.sin(u * 8 + seed) + (1 - Math.abs(u)) * Math.pow(v, 6) * 0.04,
        -0.14 * u * u * w + 0.03 * Math.sin(u * 13 + v * 5 + seed) * v);
    }
    g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide }));
  }
  function ribbonTail(sgn, len, phase) {
    const steps = 26, pos = [], idx = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = sgn * (0.015 + 0.07 * t) + 0.018 * Math.sin(t * 8 + phase), cy = -len * t, cz = 0.115 + 0.025 * Math.sin(t * 6 + phase);
      const tw = Math.sin(t * 5 + phase) * 0.9, w = 0.013 * (1 - t * 0.15);
      pos.push(cx - Math.cos(tw) * w, cy, cz - Math.sin(tw) * w, cx + Math.cos(tw) * w, cy, cz + Math.sin(tw) * w);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    // swallowtail cut at the end
    const last = steps * 2; pos[last * 3 + 1] += 0.012; pos[(last + 1) * 3 + 1] += 0.012;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return new THREE.Mesh(g, ribbonMat);
  }
  // soft sparkles while the flowers open
  const SPK = 220;
  const spkGeo = new THREE.BufferGeometry();
  const spkPos = new Float32Array(SPK * 3), spkCol = new Float32Array(SPK * 4);
  spkGeo.setAttribute('position', new THREE.BufferAttribute(spkPos, 3)); spkGeo.setAttribute('color', new THREE.BufferAttribute(spkCol, 4));
  const spkTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,230,240,0.6)'); gr.addColorStop(1, 'rgba(255,200,220,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const spkPts = new THREE.Points(spkGeo, new THREE.PointsMaterial({ size: 14, sizeAttenuation: false, map: spkTex, vertexColors: true, transparent: true, depthWrite: false }));
  spkPts.frustumCulled = false; spkPts.renderOrder = 10;
  const sparks = []; let spkHead = 0;
  function sparkle(at, scale, n) {
    for (let i = 0; i < n; i++) {
      sparks[spkHead] = { p: at.clone().add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(scale * 0.06)), v: new THREE.Vector3(rnd(-1, 1), rnd(0.2, 1.2), rnd(-0.5, 1)).multiplyScalar(scale * 0.25), t: 0, life: rnd(0.6, 1.2) };
      spkHead = (spkHead + 1) % SPK;
    }
  }

  function makeWrap(color, rScale, seed) {
    const g = new THREE.CylinderGeometry(0.34 * rScale, 0.035, 0.62, 72, 12, true);
    g.translate(0, 0.19, 0); // bottom tip at -0.12, rim around 0.5
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const v = (y + 0.12) / 0.62, th = Math.atan2(z, x), len = Math.hypot(x, z) || 1;
      const wr = 1 + (0.05 * Math.sin(th * 11 + seed) + 0.025 * Math.sin(th * 27 + seed * 2)) * v;
      x *= wr; z *= wr;
      const front = z / len; // +1 = towards the camera
      y += v * v * (0.16 * (1 - front) * 0.5 + 0.06 * Math.max(0, front)) + Math.pow(v, 5) * 0.025 * Math.sin(th * 8 + seed);
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide }));
  }

  const STYLES = ['tulips', 'roses', 'pastel'];
  let styleIdx = Math.floor(Math.random() * 3);
  const STYLE_TYPES = {
    tulips: ['tulip', 'tulip', 'tulip', 'tulip', 'tulip', 'tulip', 'breath'],
    roses: ['rose', 'rose', 'rose', 'rose', 'rose', 'peony', 'peony', 'ranunculus', 'ranunculus', 'hydrangea', 'hydrangea', 'spray', 'breath', 'breath'],
    pastel: ['tulip', 'tulip', 'tulip', 'ranunculus', 'ranunculus', 'hydrangea', 'peony', 'breath', 'spray'],
  };
  function build(style) {
    const root = new THREE.Group(), upper = new THREE.Group(), items = [], geos = [];
    upper.position.y = 0.3; root.add(upper);
    const toUpper = v => v.clone().sub(new THREE.Vector3(0, 0.3, 0));

    // paper: blush outside, white inside, plus satin ribbon and bow
    const wrapOut = makeWrap('#f3c3d1', 1.07, rnd(0, 6)); wrapOut.rotation.y = 0.3;
    const wrapIn = makeWrap('#fbf2f0', 1.0, rnd(0, 6));
    const sheer = makeWrap('#ffffff', 1.16, rnd(0, 6)); sheer.rotation.y = -0.5;
    sheer.material = new THREE.MeshPhysicalMaterial({ color: '#fff7fa', transparent: true, opacity: 0.42, roughness: 0.25, sheen: 1, sheenColor: new THREE.Color('#ffe0ec'), side: THREE.DoubleSide, depthWrite: false });
    sheer.renderOrder = 5;
    const wrap = new THREE.Group(); wrap.add(wrapOut, wrapIn, sheer); root.add(wrap);
    geos.push(sheer.geometry);
    geos.push(wrapOut.geometry, wrapIn.geometry);
    const FLAP = ['#f6cad8', '#fffaf8', '#f9e0e8', '#fffaf8', '#f3bfd0'];
    for (let i = 0; i < 5; i++) {
      const f = makeFlap(FLAP[i], rnd(0, 6)); geos.push(f.geometry);
      const fan = (i / 4 - 0.5) * 1.5 + rnd(-0.08, 0.08);
      f.position.set(Math.sin(fan) * 0.05, 0.12, -0.1 - Math.abs(fan) * 0.02);
      f.rotation.set(-0.28, 0, -fan * 0.75);
      f.scale.set(0.5, 0.74, 0.5);
      wrap.add(f);
    }
    const bow = new THREE.Group(); bow.position.y = 0.07; bow.scale.setScalar(1.15);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 10, 48), ribbonMat); band.rotation.x = Math.PI / 2; band.scale.set(1, 1, 1.6); bow.add(band);
    for (const sgn of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 12, 40), ribbonMat);
      loop.position.set(sgn * 0.05, 0.008, 0.11); loop.scale.set(1.2, 0.6, 0.5); loop.rotation.z = sgn * 0.35; bow.add(loop);
      bow.add(ribbonTail(sgn, rnd(0.24, 0.3), rnd(0, 6)), ribbonTail(sgn * 0.6, rnd(0.32, 0.4), rnd(0, 6)));
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), ribbonMat); knot.position.set(0, 0.005, 0.11); bow.add(knot);
    root.add(bow);
    const stems = new THREE.Group();
    const cutMat = new THREE.MeshStandardMaterial({ color: '#9fcf8f', roughness: 0.7 });
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39996, r = Math.sqrt(i / 11) * 0.03, L = rnd(0.36, 0.46);
      const cyl = new THREE.CylinderGeometry(0.0075, 0.0075, L, 8); geos.push(cyl);
      const m = new THREE.Mesh(cyl, stemMat); m.position.set(Math.cos(a) * r, -L / 2 - 0.04, Math.sin(a) * r);
      m.rotation.z = Math.cos(a) * 0.06; m.rotation.x = Math.sin(a) * 0.06;
      const cap = new THREE.Mesh(new THREE.CircleGeometry(0.0075, 8), cutMat); cap.rotation.x = Math.PI / 2; cap.position.y = -L / 2; geos.push(cap.geometry);
      m.add(cap); stems.add(m);
    }
    root.add(stems);

    // heads arranged on a dome, golden angle, so every bouquet is different
    const n = style === 'tulips' ? 19 : 26, heads = [];
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + rnd(-0.2, 0.2), r = Math.sqrt((i + 0.5) / n);
      const lift = style === 'tulips' ? 0.03 : 0;
      const pos = new THREE.Vector3(Math.cos(a) * r * 0.36, 0.6 + lift + (1 - r * r) * (0.14 + lift) + rnd(-0.03, 0.03), Math.sin(a) * r * 0.22 + 0.05);
      const type = i === 0 ? (style === 'roses' ? 'peony' : 'tulip') : pick(STYLE_TYPES[style]);
      const f = type === 'breath' ? makeBreath() : type === 'hydrangea' ? makeHydrangea() : makeHead(type);
      geos.push(...f.geos);
      const dir = new THREE.Vector3(pos.x * 1.1, pos.y - 0.25, pos.z + 0.45).normalize();
      f.head.quaternion.setFromUnitVectors(Y, dir);
      f.head.position.copy(toUpper(pos));
      upper.add(f.head);
      // stem
      const curve = new THREE.CatmullRomCurve3([toUpper(new THREE.Vector3(rnd(-0.02, 0.02), -0.1, 0)), toUpper(new THREE.Vector3(pos.x * 0.35, 0.38, pos.z * 0.3)), toUpper(pos.clone().addScaledVector(dir, -f.R * 0.15))]);
      const sg = new THREE.TubeGeometry(curve, 12, 0.0065, 5); geos.push(sg);
      upper.add(new THREE.Mesh(sg, stemMat));
      const delay = 0.35 + r * 0.9 + rnd(0, 0.15);
      heads.push({ ...f, delay, seed: Math.random() * 6 });
      // a glossy rose leaf under some heads
      if (type === 'tulip' && Math.random() < 0.45) {
        const lg = leafGeo(false, '#4f8a5a', '#8cbf94'); geos.push(lg);
        const leaf = new THREE.Mesh(lg, leafMat);
        const out = new THREE.Vector3(pos.x * 1.4, 0.9, pos.z + 0.15).normalize();
        leaf.quaternion.setFromUnitVectors(Y, out); leaf.position.copy(toUpper(new THREE.Vector3(pos.x * 0.5, 0.42, pos.z * 0.5)));
        const sc = rnd(0.2, 0.28); leaf.scale.set(sc * 0.32, sc, sc * 0.32); upper.add(leaf);
        items.push({ obj: leaf, delay: delay + 0.1, s: sc, sx: 0.32 });
      } else if (type !== 'breath' && type !== 'tulip' && Math.random() < 0.55) {
        const lg = leafGeo(false, '#2c5f37', '#5e9a5f'); geos.push(lg);
        const leaf = new THREE.Mesh(lg, leafMat);
        const out = new THREE.Vector3(pos.x, 0.05, pos.z + 0.1).normalize().add(new THREE.Vector3(0, 0.4, 0)).normalize();
        leaf.quaternion.setFromUnitVectors(Y, out); leaf.position.copy(toUpper(pos.clone().addScaledVector(dir, -0.09)));
        leaf.scale.setScalar(rnd(0.1, 0.13)); upper.add(leaf);
        items.push({ obj: leaf, delay: delay + 0.2, s: leaf.scale.x });
      }
    }
    // eucalyptus sprigs round the edge
    const euc = leafGeo(true, '#7f9f8c', '#b4cbbd'); geos.push(euc);
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (i / 8) + rnd(-0.15, 0.15);
      const end = new THREE.Vector3(-Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.32, rnd(-0.12, 0.05));
      const curve = new THREE.CatmullRomCurve3([toUpper(new THREE.Vector3(0, 0.3, -0.02)), toUpper(new THREE.Vector3(end.x * 0.6, end.y * 0.92, end.z)), toUpper(end)]);
      const sg = new THREE.TubeGeometry(curve, 10, 0.004, 4); geos.push(sg);
      const st = new THREE.Mesh(sg, stemMat); upper.add(st); items.push({ obj: st, delay: 0.15 + i * 0.03, s: 1 });
      for (let t = 0.35, k = 0; t <= 1.0; t += 0.11, k++) {
        const P = curve.getPoint(t), T = curve.getTangent(t);
        for (const sgn of [-1, 1]) {
          const side = new THREE.Vector3().crossVectors(T, new THREE.Vector3(0, 0, 1)).normalize().multiplyScalar(sgn);
          const d = T.clone().multiplyScalar(0.5).add(side).normalize();
          const lf = new THREE.Mesh(euc, leafMat);
          lf.quaternion.setFromUnitVectors(Y, d); lf.position.copy(P);
          const sc = 0.045 * (1.15 - t * 0.5); lf.scale.setScalar(sc); upper.add(lf);
          items.push({ obj: lf, delay: 0.2 + i * 0.03 + t * 0.3, s: sc });
        }
      }
    }
    root.rotation.x = 0.28;
    root.visible = false;
    scene.add(root);
    if (!spkPts.parent) scene.add(spkPts);
    for (const it of items) it.obj.scale.setScalar(0.0001);
    for (const h of heads) h.head.scale.setScalar(0.0001);
    wrap.scale.setScalar(0.0001); bow.scale.setScalar(0.0001);
    return { root, upper, wrap, bow, stems, heads, items, geos };
  }

  function spawn(want) {
    if (current) drop();
    const style = STYLES.includes(want) ? want : STYLES[styleIdx++ % STYLES.length];
    current = build(style); current.style = style;
    ribbonMat.color.set(current.style === 'tulips' ? '#f7e6ea' : pick(['#e0457a', '#f3a5bf']));
  }
  // shaking the bouquet lets a few petals go
  function shed(c, n) {
    c.root.updateMatrixWorld(true);
    const s = c.root.scale.x;
    for (let j = 0; j < n; j++) {
      const h = pick(c.heads); if (!h.petals.length) continue;
      const p = h.petals.filter(q => !q.gone).pop(); if (!p || !p.hold.children[0]) continue;
      p.gone = true; const m = p.hold.children[0];
      scene.attach(m);
      falling.push({ m, petal: true, t: 0, life: rnd(2.2, 3.2), s0: m.scale.clone(), v: new THREE.Vector3(rnd(-0.3, 0.3) * s, rnd(0, 0.3) * s, rnd(0, 0.3) * s), av: new THREE.Vector3(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)), ph: Math.random() * 6 });
    }
  }
  let lastPose = null, shedCool = 0;

  function drop() {
    if (!current) return;
    const c = current; current = null;
    c.root.updateMatrixWorld(true);
    const meshes = [];
    c.root.traverse(o => { if (o.isMesh || o.isInstancedMesh) meshes.push(o); });
    const s = c.root.scale.x;
    for (const m of meshes) {
      if (m.getWorldScale(new THREE.Vector3()).x < 1e-3) continue;
      scene.attach(m);
      const petal = !!m.userData.petal;
      falling.push({
        m, petal, t: 0, life: petal ? rnd(1.8, 2.6) : rnd(0.9, 1.3), s0: m.scale.clone(),
        v: new THREE.Vector3(rnd(-0.6, 0.6) * s, rnd(0.1, 0.8) * s, rnd(-0.2, 0.6) * s),
        av: new THREE.Vector3(rnd(-5, 5), rnd(-5, 5), rnd(-5, 5)), ph: Math.random() * 6,
      });
    }
    scene.remove(c.root);
    falling.batchGeos = (falling.batchGeos || []).concat(c.geos);
  }

  let drewLast = false;
  function render(now, pose, dt) {
    const t = now / 1000;
    if (current && pose) {
      const c = current, age = pose.age;
      if (lastPose && age > 2.2 && pose.shake !== false) {
        const sp = Math.hypot(pose.x - lastPose.x, pose.y - lastPose.y) / Math.max(dt, 1e-3) / H;
        shedCool -= dt;
        if (sp > 1.6 && shedCool <= 0) { shed(c, 2 + Math.floor(Math.random() * 3)); shedCool = 0.25; }
      }
      lastPose = { x: pose.x, y: pose.y };
      c.root.visible = age >= 0;
      const s = pose.size * 5.2;
      c.root.position.set(pose.x - W / 2, H / 2 - pose.y, 0);
      c.root.scale.setScalar(s);
      c.root.rotation.z = -pose.ang;
      c.upper.rotation.z = -pose.sway * 0.7;
      c.upper.rotation.x = Math.sin(t * 0.9) * 0.02;
      const ws = Math.max(0.0001, easeOutBack(clamp01(age / 0.4)));
      c.wrap.scale.setScalar(ws); c.stems.scale.set(1, Math.max(0.0001, clamp01(age / 0.5)), 1); c.bow.scale.setScalar(Math.max(0.0001, easeOutBack(clamp01((age - 0.15) / 0.4))));
      for (const h of c.heads) {
        const k = (age - h.delay);
        h.head.scale.setScalar(Math.max(0.0001, easeOutBack(clamp01(k / 0.5))));
        const b = clamp01(k / 2.0);
        if (k > 0.05 && !h.sparked) { h.sparked = true; c.root.updateMatrixWorld(true); sparkle(h.head.getWorldPosition(new THREE.Vector3()), s, h.petals.length ? 7 : 3); }
        for (const p of h.petals) p.hold.rotation.x = p.closed + (p.open - p.closed) * easeOutCubic(clamp01((b - p.d) / 0.55));
      }
      for (const it of c.items) { const k = Math.max(0.0001, it.s * easeOutBack(clamp01((age - it.delay) / 0.45))); it.sx ? it.obj.scale.set(k * it.sx, k, k * it.sx) : it.obj.scale.setScalar(k); }
    } else if (current && !pose) current.root.visible = false;

    for (let i = falling.length - 1; i >= 0; i--) {
      const f = falling[i]; f.t += dt;
      const s = f.m.parent ? 1 : 1;
      if (f.petal) {
        f.v.y -= H * 0.5 * dt; f.v.multiplyScalar(Math.pow(0.25, dt));
        f.m.position.x += (f.v.x + Math.sin(t * 3 + f.ph) * H * 0.08) * dt;
      } else { f.v.y -= H * 2.2 * dt; f.m.position.x += f.v.x * dt; }
      f.m.position.y += f.v.y * dt; f.m.position.z += f.v.z * dt;
      f.m.rotation.x += f.av.x * dt; f.m.rotation.y += f.av.y * dt; f.m.rotation.z += f.av.z * dt;
      const k = clamp01((f.life - f.t) / 0.5);
      f.m.scale.copy(f.s0).multiplyScalar(Math.max(0.0001, k));
      if (f.t > f.life) { scene.remove(f.m); falling.splice(i, 1); }
    }
    if (!falling.length && falling.batchGeos) { for (const g of falling.batchGeos) g.dispose(); falling.batchGeos = null; }

    let live = 0;
    for (let i = 0; i < SPK; i++) {
      const sp = sparks[i];
      if (!sp || sp.t > sp.life) { spkCol[i * 4 + 3] = 0; continue; }
      sp.t += dt; sp.v.multiplyScalar(Math.pow(0.3, dt)); sp.p.addScaledVector(sp.v, dt);
      const a = Math.sin(Math.PI * clamp01(sp.t / sp.life)) * (0.7 + 0.3 * Math.sin(t * 40 + i));
      spkPos[i * 3] = sp.p.x; spkPos[i * 3 + 1] = sp.p.y; spkPos[i * 3 + 2] = sp.p.z;
      spkCol[i * 4] = 1; spkCol[i * 4 + 1] = 0.92; spkCol[i * 4 + 2] = 0.96; spkCol[i * 4 + 3] = a; live++;
    }
    spkGeo.attributes.position.needsUpdate = true; spkGeo.attributes.color.needsUpdate = true;
    const any = (current && current.root.visible) || falling.length || live;
    if (any || drewLast) renderer.render(scene, camera);
    drewLast = !!any;
  }

  return { resize, spawn, drop, render, get active() { return !!current; } };
}
