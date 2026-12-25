// 3D-blokka. Formen er bygd etter mål, og overflaten er hentet fra bildene i bilder/:
// hvert punkt på modellen får fargen det har på bildet (kameraprojeksjon).
// Alle mål er i millimeter. Origo er midt i blokka, forsiden peker mot +z.
import * as T from './vendor/three.module.min.js';

const W = 105, H = 105, D = 35, F = D / 2, R = 5;
// Lommer: side (1 foran, -1 bak), senter y, bredde, høyde, hjørneradius, dybde
const LOMMER = [
  { side: 1, y: 24.4, w: 80.6, h: 20.8, r: 10.3, d: 15 },
  { side: 1, y: -22.1, w: 81.4, h: 33.1, r: 7, d: 20 },
  { side: -1, y: 24.6, w: 80.6, h: 21.4, r: 10.6, d: 10 },
  { side: -1, y: -24.1, w: 81, h: 21.1, r: 10.5, d: 6 },
];
// Hver kant: hvilken lomme, og øvre (1) eller nedre (-1) leppe
const KANT = { '15i': [0, 1], '15f': [0, -1], '20t': [1, 1], '20s': [1, -1], '10i': [2, 1], '10f': [2, -1], '6f': [3, 1], '6i': [3, -1] };
// Steinlista: slipt, loddrett front, skrå fas og så en flat, grov overside
const STEIN = { bunn: -38.6, front: 7.7, topp: 13, fas: 5.2, dybde: 19.6 };

function kontur(w, h, r, cy, inn = 0) {
  const p = [], a = w / 2 - r, b = h / 2 - r, q = Math.max(.1, r - inn), n = 14;
  for (const [sx, sy, v] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]])
    for (let i = 0; i <= n; i++) { const t = (v + i / n) * Math.PI / 2; p.push([sx * a + q * Math.cos(t), cy + sy * b + q * Math.sin(t)]); }
  return p;
}
class Nett {
  pos = []; idx = [];
  stripe(ringer) {
    const n = ringer[0].p.length, s = this.pos.length / 3;
    for (const { p, z } of ringer) for (let i = 0; i <= n; i++) this.pos.push(...p[i % n], z);
    for (let k = 0; k < ringer.length - 1; k++) for (let i = 0; i < n; i++) { const a = s + k * (n + 1) + i, b = a + n + 1; this.idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  flate(ytre, hull, z) {
    const v2 = q => q.map(([x, y]) => new T.Vector2(x, y)), s = this.pos.length / 3;
    for (const [x, y] of [ytre, ...hull].flat()) this.pos.push(x, y, z);
    for (const t of T.ShapeUtils.triangulateShape(v2(ytre), hull.map(v2))) this.idx.push(...t.map(i => i + s));
  }
  ferdig() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setIndex(this.idx); g.computeVertexNormals(); return g; }
}
function kropp() {
  const N = new Nett(), n = 10, ringer = [];
  for (const s of [-1, 1]) for (let j = 0; j <= n; j++) { const t = (s < 0 ? n - j : j) / n * Math.PI / 2; ringer.push({ p: kontur(W, H, 10, 0, R * (1 - Math.cos(t))), z: s * (F - R + R * Math.sin(t)) }); }
  N.stripe(ringer);
  const k = 2.6;
  for (const s of [1, -1]) {
    const L = LOMMER.filter(l => l.side === s);
    N.flate(kontur(W, H, 10, 0, R), L.map(l => kontur(l.w, l.h, l.r, l.y, -k)), s * F);
    for (const l of L) {
      const rr = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI / 2; rr.push({ p: kontur(l.w, l.h, l.r, l.y, -k * (1 - Math.sin(t))), z: s * (F - k * (1 - Math.cos(t))) }); }
      const b = Math.min(3, l.d / 3); // myk overgang mot bunnen
      for (let i = 0; i <= 5; i++) { const t = i / 5 * Math.PI / 2; rr.push({ p: kontur(l.w, l.h, l.r, l.y, b * (1 - Math.cos(t))), z: s * (F - l.d + b * (1 - Math.sin(t))) }); }
      N.stripe(rr); N.flate(kontur(l.w, l.h, l.r, l.y, b), [], s * (F - l.d));
    }
  }
  return N.ferdig();
}

const VERT = `varying vec3 p, n; void main(){ p = position; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
// Bildepunkt for et punkt på modellen. Bildene er 620 px, tatt rett forfra på omtrent 70 cm.
const FELLES = `
precision highp float; varying vec3 p, n;
uniform sampler2D foran, bak, sidebilde, tre; uniform float vri; 
vec2 bilde(vec3 q, float s){ float k = 5.77 * 687. / (700. - s * q.z); vec2 px = vec2(310.3 + s * q.x * k, 309. - q.y * k); return vec2(px.x / 620., 1. - px.y / 620.); }`;

const FRAG_TRE = FELLES + `
void main(){
  vec3 a = abs(normalize(n)); bool ytre = abs(p.x) > 47. || abs(p.y) > 47.;
  float s = p.z > (ytre ? 0. : -5.) ? 1. : -1.; // den dype lommen foran går forbi midten
  vec3 foto = s > 0. ? texture2D(foran, bilde(p, 1.)).rgb : texture2D(bak, bilde(p, -1.)).rgb, c = foto;
  if (ytre) {
    float t = p.x > 0. ? -1. : 1.;
    vec3 ende = texture2D(sidebilde, vec2(.5 + t * p.z / 35.4, .5 + p.y / 105.6)).rgb;
    vec3 topp = texture2D(tre, vec2(p.x, p.z) / 73.).rgb * (p.y > 0. ? 1.06 : .62);
    vec3 rundt = mix(topp, ende, smoothstep(.45, .8, a.x / (a.x + a.y + .001)));
    c = mix(rundt, foto, smoothstep(.35, .8, a.z));
  } else if (a.z < .8) {
    float cy = s > 0. ? (p.y > 0. ? 24.4 : -22.1) : (p.y > 0. ? 24.6 : -24.1);
    float inne = 17.5 - s * p.z, opp = p.y < cy ? 1. : 0.;
    vec3 vegg = texture2D(tre, vec2(p.x + p.y * a.x, p.z + a.x * p.y) / 73.).rgb;
    vegg *= mix(mix(.62, 1.04, opp), .82, a.x) * (1. - inne * .012);
    c = mix(foto, vegg, (1. - smoothstep(.3, .8, a.z)) * vri * smoothstep(.6, 2.6, inne));
  }
  gl_FragColor = vec4(c, 1.);
}`;
const FRAG_STEIN = FELLES + `
uniform sampler2D stein;
void main(){
  vec3 m = normalize(n), c;
  if (p.z > FRONT - .06 && p.y < KNEKK) c = texture2D(foran, bilde(p, 1.)).rgb; // slipt front
  else {
    float dyp = FRONT - p.z;
    vec3 grov = texture2D(stein, vec2(p.x, dyp + (p.y - KNEKK) * .8) / vec2(88., 44.)).rgb;
    c = grov * (.52 + .62 * max(0., dot(m, normalize(vec3(-.25, .8, .55))))) * (1. - smoothstep(9., 20., dyp) * .38);
  }
  gl_FragColor = vec4(c, 1.);
}`.replaceAll('FRONT', (F - .15).toFixed(2)).replaceAll('KNEKK', (STEIN.bunn + STEIN.front).toFixed(2));
const FRAG_TAU = FELLES + `uniform sampler2D tau; uniform float knute;
void main(){ vec2 px = vec2(310.3 + p.x * 5.663, 519. - p.y * 5.663); vec4 c = texture2D(tau, vec2(px.x / 620., 1. - px.y / 230.));
  if (p.y < 52.6 && knute < .5) c = texture2D(sidebilde, vec2(.503 + n.z * .036, .5 + p.y / 105.6));
  if (knute > .5) { if (c.a < .5) discard; gl_FragColor = vec4(c.rgb, 1.); } else gl_FragColor = vec4(c.rgb * (.72 + .28 * abs(n.z)), 1.); }`;

const TAU = [[315, 685], [315, 560], [315, 450], [317, 425], [327, 398], [353, 367], [381, 343.5], [409, 315.5], [437, 287.5], [465, 261.5], [493, 239.5], [521, 219], [549, 201], [577, 192], [605, 193.5], [633, 207], [661, 226.5], [689, 248], [717, 270], [760, 300], [800, 328], [836, 346], [860, 368], [884, 398], [894, 425], [896, 450], [896, 560], [896, 685]];

// bilder: funksjon fra filnavn til adresse. flyttet: får skjermpunktet for valgt kant hver gang noe tegnes
export async function lagBlokk(canvas, { velg, flyttet, bilder = f => 'materialer/' + f }) {
  const last = new T.TextureLoader(), hent = async (fil, gjenta) => { const t = await last.loadAsync(bilder(fil)); t.anisotropy = 8; if (gjenta) t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  const [foran, bak, sidebilde, tre, tau, stein] = await Promise.all([hent('foran.webp'), hent('bak.webp'), hent('side.webp'), hent('tre.webp', true), hent('tau.webp'), hent('stein.webp', true)]);
  const ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  ren.outputColorSpace = T.LinearSRGBColorSpace; // bildene vises nøyaktig som de er
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2.5));
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(16, 1, 100, 2500), blokk = new T.Group(); scene.add(blokk);
  const u = { foran: { value: foran }, bak: { value: bak }, sidebilde: { value: sidebilde }, tre: { value: tre }, stein: { value: stein }, vri: { value: 1 }, };
  const mat = f => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: u, side: T.DoubleSide });
  blokk.add(new T.Mesh(kropp(), mat(FRAG_TRE)));

  { // Steinlista som tverrsnitt trukket langs bredden
    const prof = [[0, 0], [0, STEIN.front]];
    for (let i = 1; i <= 7; i++) { const q = i / 7; prof.push([STEIN.fas * q, STEIN.front + (STEIN.topp - STEIN.front) * Math.sin(q * Math.PI / 2) ** .92]); }
    for (let i = 1; i <= 18; i++) prof.push([STEIN.fas + (STEIN.dybde - STEIN.fas) * i / 18, STEIN.topp]);
    const nx = 260, pos = [], idx = [], stoy = (x, d) => (Math.sin(x * .31 + d * .4) * .28 + Math.sin(x * .83 - d * .9 + 2) * .2 + Math.sin(x * 1.9 + d * 1.7) * .16 + Math.sin(x * 3.7 - d * 2.9) * .1 + Math.sin(x * 6.1 + d * 5.3) * .06);
    // Front og grov del får hvert sitt sett med punkter, så knekken blir skarp
    for (const [a, b] of [[0, 1], [1, prof.length - 1]]) {
      const st = pos.length / 3, n = b - a + 1;
      for (let i = 0; i <= nx; i++) for (let k = a; k <= b; k++) { const x = -40.6 + 81.2 * i / nx, [d, y] = prof[k], u = k < 2 ? 0 : Math.min(1, d / 3); pos.push(x, STEIN.bunn + y + stoy(x, d) * u, F - .15 - d - (k > 1 && d < 6 ? stoy(x + 40, y * 2) * .5 * u : 0)); }
      for (let i = 0; i < nx; i++) for (let k = 0; k < n - 1; k++) { const p = st + i * n + k; idx.push(p, p + n, p + 1, p + 1, p + n, p + n + 1); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    blokk.add(new T.Mesh(g, mat(FRAG_STEIN)));
  }

  const mm = ([x, y]) => new T.Vector3((x - 605.3) / 5.663, (689 - y) / 5.663, 0);
  const tm = k => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_TAU, uniforms: { ...u, tau: { value: tau }, knute: { value: k } }, side: T.DoubleSide });
  blokk.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(TAU.map(mm), false, 'centripetal'), 220, 1.55, 14), tm(0)));
  const kn = new T.PlaneGeometry(27, 17); { const a = mm([808, 335]); kn.translate(a.x, a.y, 0); }
  for (const z of [-1.7, 0, 1.7]) { const m = new T.Mesh(kn, tm(1)); m.position.z = z; blokk.add(m); }

  // Strek langs valgt kant, med hvit kontur så den synes på både tre og stein
  const strek = new T.Group(), kapsel = r => { const g = new T.CapsuleGeometry(r, 1, 6, 18); g.rotateZ(Math.PI / 2); return g; };
  const indre = new T.Mesh(kapsel(1.25), new T.MeshBasicMaterial()), ytre = new T.Mesh(kapsel(2.05), new T.MeshBasicMaterial({ color: '#fff', side: T.BackSide }));
  strek.add(ytre, indre); blokk.add(strek); const farge = indre.material.color; farge.setRGB(0, 0, 0);
  let lengde = 60;
  const strekk = q => { for (const [m, r] of [[indre, 1.25], [ytre, 2.05]]) { const v = m.geometry.attributes.position; m.geometry.userData.x ??= Float32Array.from({ length: v.count }, (_, i) => v.getX(i)); const x0 = m.geometry.userData.x; for (let i = 0; i < v.count; i++) v.setX(i, x0[i] + Math.sign(x0[i]) * (lengde * q / 2 - .5)); v.needsUpdate = true; } };

  // Usynlige trykkflater
  const flater = Object.entries(KANT).map(([id, [li, o]]) => { const l = LOMMER[li], h = l.h / 2 + 9, m = new T.Mesh(new T.BoxGeometry(100, h, 1)); m.position.set(0, l.y + o * h / 2, l.side * (F + 1)); m.layers.set(1); m.userData.id = id; blokk.add(m); return m; });

  const c = document.createElement('canvas'); c.width = 256; c.height = 64; { const g = c.getContext('2d'); g.scale(1, .25); const r = g.createRadialGradient(128, 128, 20, 128, 128, 128); r.addColorStop(0, 'rgba(30,28,25,.42)'); r.addColorStop(.6, 'rgba(30,28,25,.13)'); r.addColorStop(1, 'rgba(30,28,25,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }
  const sky = new T.Mesh(new T.PlaneGeometry(150, 15), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); sky.position.set(0, -55, -25); scene.add(sky);

  let slutt = false, yaw = -1.2, pitch = .1, my = 0, mp = 0, valgt = null, styrke = 0, gar = false, sist = 0, drar = false, fart = 0;
  const mal = new T.Color(), rolig = matchMedia('(prefers-reduced-motion: reduce)'), pkt = new T.Vector3();
  const tegn = () => {
    blokk.rotation.set(pitch, yaw, 0); strekk(1 - (1 - styrke) ** 3);
    const v = Math.acos(Math.min(1, Math.abs(Math.cos(yaw)) * Math.cos(pitch))); u.vri.value = Math.min(1, Math.max(0, (v - .05) / .15));
    ren.render(scene, cam);
    if (flyttet && valgt) { pkt.copy(strek.position); pkt.x = -Math.sign(strek.position.z) * lengde / 2; blokk.localToWorld(pkt).project(cam); flyttet((pkt.x + 1) / 2 * canvas.clientWidth, (1 - pkt.y) / 2 * canvas.clientHeight, Math.cos(yaw) * strek.position.z > 0); }
  };
  function steg(t) {
    if (slutt) return;
    const dt = Math.min(.05, (t - sist) / 1000 || .016), k = rolig.matches ? 1 : 1 - Math.exp(-dt * 10); sist = t;
    if (!drar) { yaw += (my - yaw) * k; pitch += (mp - pitch) * k; }
    styrke += (1 - styrke) * Math.min(1, dt * 7); farge.lerp(mal, Math.min(1, dt * 14)); tegn();
    if (drar || styrke < .99 || Math.abs(farge.r - mal.r) + Math.abs(farge.b - mal.b) > .01 || Math.abs(my - yaw) + Math.abs(mp - pitch) > .001) requestAnimationFrame(steg); else gar = false;
  }
  const start = () => { if (!gar) { gar = true; sist = performance.now(); requestAnimationFrame(steg); } };
  function storrelse() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    ren.setSize(w, h, false); cam.aspect = w / h; const t = Math.tan(cam.fov * Math.PI / 360);
    cam.position.set(0, 15, Math.max(158 / 2 / t, 134 / 2 / t / cam.aspect) + 18); cam.lookAt(0, 15, 0); cam.updateProjectionMatrix(); start();
  }
  const maaler = new ResizeObserver(storrelse); maaler.observe(canvas); storrelse();

  const snu = () => { my += Math.PI; mp = VIPP; start(); };
  let p0 = null, forrige = null; const HVILE = -.3, VIPP = .14; let forst = true;
  canvas.addEventListener('pointerdown', e => { p0 = { x: e.clientX, y: e.clientY, yaw, pitch, flytt: false }; drar = true; canvas.setPointerCapture(e.pointerId); start(); });
  canvas.addEventListener('pointermove', e => { if (!p0) return; const dx = e.clientX - p0.x, dy = e.clientY - p0.y; if (Math.hypot(dx, dy) > 7) p0.flytt = true; if (p0.flytt) { fart = e.movementX || 0; yaw = p0.yaw + dx * .011; pitch = Math.max(-.6, Math.min(.6, p0.pitch + dy * .006)); } });
  const slipp = e => {
    if (!p0) return; drar = false;
    if (p0.flytt) { const s = yaw + fart * .03; my = Math.round((s - HVILE) / Math.PI) * Math.PI + HVILE; mp = VIPP; }
    else if (e.type === 'pointerup') { const r = canvas.getBoundingClientRect(), ray = new T.Raycaster(); ray.layers.set(1); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const t = ray.intersectObjects(flater)[0];
      // To raske trykk snur blokka. Ett trykk velger kant, men venter så vidt for å se om det kommer ett til
      if (forrige && e.timeStamp - forrige.t < 320 && Math.hypot(e.clientX - forrige.x, e.clientY - forrige.y) < 45) { clearTimeout(forrige.vent); forrige = null; snu(); }
      else forrige = { t: e.timeStamp, x: e.clientX, y: e.clientY, vent: t && setTimeout(() => { if (!slutt) velg(t.object.userData.id); }, 260) }; }
    p0 = null; start();
  };
  canvas.addEventListener('pointerup', slipp); canvas.addEventListener('pointercancel', slipp);

  return {
    vis(id, f) {
      mal.setStyle(f, T.LinearSRGBColorSpace); const knip = id === 'knip';
      if (id !== valgt) {
        valgt = id; const [li, o] = KANT[id] || [0, 1], l = LOMMER[li], m = (l.side > 0 ? 0 : Math.PI) + HVILE;
        styrke = 0; farge.copy(mal); lengde = knip ? 88 : id === '20s' ? 77 : l.w - 2 * l.r + 7;
        if (knip) strek.position.set(0, 46.5, F + .3); else if (id === '20s') { strek.position.set(0, STEIN.bunn + STEIN.front + .3, F - .1); } else strek.position.set(0, l.y + o * (l.h / 2 + 1), l.side * (F - .9));
        // Synsvinkelen ligger fast. Blokka snur seg bare når kanten er på den andre siden
        if (forst || Math.cos(my) * l.side < 0) { my = m + Math.round((yaw - m) / (2 * Math.PI)) * 2 * Math.PI; mp = VIPP; forst = false; }
      }
      start();
    },
    stopp() { slutt = true; maaler.disconnect(); ren.dispose(); ren.forceContextLoss(); },
    snu,
    get side() { return Math.cos(my) > 0 ? 'foran' : 'bak'; },
    get vinkel() { return [my, mp]; },
    tegnNaa(y = my, x = mp) { yaw = y; pitch = x; styrke = 1; farge.copy(mal); tegn(); },
  };
}
