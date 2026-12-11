// «Skrzynia Janosika» — процедурный góral-сундук Three.js r170: еловый корпус с резной передней панелью (parzenica, canvas), купольная крышка на
// латунных петлях, латунный замок-сердце, полозья, 6 отсеков-категорий (pieczywo, wędliny, nabiał, ziemniaki, słodycze, kosmetyki).
// mode 'scroll' (главная): поза = чистая функция прогресса секции (?p=0.5 — стоп-кадр; скролл назад восстанавливает всё).
// mode 'shelf' (assortiment): сундук открыт, медленно вращается, отсек подсвечивается по фильтру (jn:filter), товар падает в отсек (jn:add).
// Mobile: без теней/bloom, меньше инстансов, DPR ≤ 1.25, выноски скрыты (названия — в панели).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const JN = window.JN || {};
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const span = (p, a, b) => ss((p - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 127; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ── canvas-текстуры ── */
function tex(w, h, paint, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); paint(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  t.userData.paint = () => { x.clearRect(0, 0, w, h); paint(x, w, h); t.needsUpdate = true; };
  return t;
}
function grain(x, w, h, base, dark, n = 60) {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { x.strokeStyle = rnd() > .55 ? dark : 'rgba(255,230,190,.18)'; x.lineWidth = .6 + rnd() * 2.4; x.beginPath(); const y = rnd() * h; x.moveTo(0, y);
    for (let k = 0; k <= 12; k++) x.lineTo(k * w / 12, y + Math.sin(k * .8 + y * .05) * 4 * rnd()); x.stroke(); }
  for (let k = 0; k < 3; k++) { const cx = rnd() * w, cy = rnd() * h; for (let r = 12; r > 1; r -= 2.5) { x.strokeStyle = 'rgba(70,40,15,.22)'; x.beginPath(); x.ellipse(cx, cy, r * 2, r, 0, 0, 7); x.stroke(); } }
}
const spruce = () => tex(512, 256, (x, w, h) => grain(x, w, h, '#b07a45', 'rgba(90,52,22,.45)'));
function heartPath(x, cx, cy, s) { x.beginPath(); x.moveTo(cx, cy + s * .35); x.bezierCurveTo(cx - s * 1.1, cy - s * .5, cx - s * .45, cy - s * 1.15, cx, cy - s * .45); x.bezierCurveTo(cx + s * .45, cy - s * 1.15, cx + s * 1.1, cy - s * .5, cx, cy + s * .35); x.closePath(); }
// резная передняя панель: parzenica (две «рогатые» петли + сердце) красным, обводка «резьбы» тёмным
const frontTex = () => tex(1024, 512, (x, w, h) => {
  grain(x, w, h, '#c08a52', 'rgba(90,52,22,.4)', 80);
  x.strokeStyle = 'rgba(60,30,10,.55)'; x.lineWidth = 10; x.strokeRect(22, 22, w - 44, h - 44);
  x.strokeStyle = 'rgba(212,162,58,.65)'; x.setLineDash([14, 10]); x.lineWidth = 4; x.strokeRect(44, 44, w - 88, h - 88); x.setLineDash([]);
  const loop = (s) => { x.beginPath(); x.moveTo(w / 2, h * .78); x.bezierCurveTo(w / 2 + s * 120, h * .7, w / 2 + s * 300, h * .72, w / 2 + s * 330, h * .45);
    x.bezierCurveTo(w / 2 + s * 350, h * .22, w / 2 + s * 250, h * .16, w / 2 + s * 205, h * .3); x.bezierCurveTo(w / 2 + s * 170, h * .42, w / 2 + s * 230, h * .5, w / 2 + s * 250, h * .4); x.stroke(); };
  [['rgba(50,22,8,.7)', 26], ['#b8321f', 14]].forEach(([c, lw]) => { x.strokeStyle = c; x.lineWidth = lw; x.lineCap = 'round'; loop(1); loop(-1);
    for (let k = -1; k <= 1; k += 2) for (let j = 0; j < 5; j++) { x.beginPath(); const ax = w / 2 + k * (110 + j * 42), ay = h * .76 - j * 6; x.ellipse(ax, ay, 12, 22, k * .5, 0, 7); x.stroke(); } });
  heartPath(x, w / 2, h * .5, 120); x.fillStyle = 'rgba(50,22,8,.7)'; x.fill(); heartPath(x, w / 2, h * .5, 104); x.fillStyle = '#b8321f'; x.fill();
  x.strokeStyle = '#e0533a'; x.lineWidth = 4; x.setLineDash([10, 8]); heartPath(x, w / 2, h * .5, 80); x.stroke(); x.setLineDash([]);
});
const plateTex = () => tex(512, 128, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f0cf78'); g.addColorStop(1, '#a87a22'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(70,45,10,.6)'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
  x.fillStyle = '#3a2508'; x.textAlign = 'center'; x.textBaseline = 'middle'; let fs = 58; do { x.font = `700 ${fs}px Kalnia, Georgia, serif`; fs -= 2; } while (x.measureText('GROTESTRAAT 127').width > w - 50 && fs > 20); x.fillText('GROTESTRAAT 127', w / 2, h / 2 + 4);
});
const feltTex = () => tex(256, 256, (x, w, h) => { x.fillStyle = '#efe6d2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { x.fillStyle = rnd() > .5 ? 'rgba(180,160,130,.25)' : 'rgba(255,255,255,.3)'; x.fillRect(rnd() * w, rnd() * h, 1, 1 + rnd() * 2); }
  x.strokeStyle = '#b8321f'; x.lineWidth = 6; x.setLineDash([12, 8]); x.strokeRect(14, 14, w - 28, h - 28); }, [1, 1]);

/* ── геометрия ── */
const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const phys = o => new THREE.MeshPhysicalMaterial(o), std = o => new THREE.MeshStandardMaterial(o);
function mesh(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }
const dmy = new THREE.Object3D();
function inst(geo, mat, n, fill, colors) { const m = new THREE.InstancedMesh(geo, mat, n); const c = new THREE.Color();
  for (let i = 0; i < n; i++) { dmy.position.set(0, 0, 0); dmy.rotation.set(0, 0, 0); dmy.scale.set(1, 1, 1); fill(i, dmy); dmy.updateMatrix(); m.setMatrixAt(i, dmy.matrix); if (colors) m.setColorAt(i, c.set(colors[i % colors.length])); }
  m.castShadow = true; m.receiveShadow = true; return m; }
function heartShape(s) { const h = new THREE.Shape(); h.moveTo(0, -s * .9); h.bezierCurveTo(-s * 1.2, -s * .1, -s * .9, s * .9, 0, s * .35); h.bezierCurveTo(s * .9, s * .9, s * 1.2, -s * .1, 0, -s * .9); return h; }

const CW = 1.4, CD = .8, CH = .58, TH = .045;   // ширина, глубина, высота корпуса, толщина доски
const CELL = { w: (CW - .12) / 3, d: (CD - .1) / 2, h: .075 };
function buildChest(Q) {
  const wood = spruce(), front = frontTex(), plate = plateTex(), felt = feltTex();
  document.fonts && document.fonts.ready.then(() => plate.userData.paint());
  const M = {
    wood: phys({ map: wood, roughness: .58, clearcoat: .25, clearcoatRoughness: .5, color: '#d9a878' }),
    dark: phys({ map: wood, roughness: .7, color: '#7a5030' }),
    front: phys({ map: front, roughness: .55, clearcoat: .3, clearcoatRoughness: .45 }),
    inner: std({ color: '#5a3a20', roughness: .9, emissive: '#ffb04a', emissiveIntensity: 0 }),
    brass: phys({ color: '#d4a23a', metalness: .92, roughness: .26, clearcoat: .5 }),
    heart: phys({ color: '#b8321f', roughness: .3, clearcoat: .9, emissive: '#5a0a00', emissiveIntensity: .2 }),
    plate: phys({ map: plate, metalness: .7, roughness: .32, emissive: '#d4a23a', emissiveIntensity: 0, emissiveMap: plate }),
    felt: std({ map: felt, roughness: 1 }),
    crust: phys({ color: '#9a5a26', roughness: .65, sheen: .5, sheenColor: '#f0c080' }), crust2: phys({ color: '#c88a3a', roughness: .5, clearcoat: .4 }),
    sausage: phys({ color: '#8e2e1c', roughness: .35, clearcoat: .7, clearcoatRoughness: .3 }), kab: phys({ color: '#6a2414', roughness: .45, clearcoat: .4 }),
    paper: std({ color: '#efe6d2', roughness: .95 }), cheese: phys({ color: '#f2d27a', roughness: .5 }), milk: phys({ color: '#fbf8f0', roughness: .15, clearcoat: .8 }),
    potato: phys({ color: '#c8a064', roughness: .85, sheen: .3, sheenColor: '#e8d0a0' }),
    candy: phys({ color: '#ffffff', roughness: .2, clearcoat: 1, clearcoatRoughness: .05 }),
    cosm: phys({ color: '#f4efe6', roughness: .25, clearcoat: .7 }), cap: phys({ color: '#d4a23a', metalness: .8, roughness: .3 }),
  };
  const layers = [];
  const L = fn => { const g = new THREE.Group(); fn(g); layers.push(g); return g; };
  const S = Q.hi ? 1 : .5;
  // 0 — Korpus: борта, дно, полозья, передняя резная панель (отдельно — выезжает при разлёте)
  L(g => {
    const sides = { f: new THREE.Group(), b: new THREE.Group(), l: new THREE.Group(), r: new THREE.Group(), d: new THREE.Group() };
    Object.values(sides).forEach(s => g.add(s));
    const fp = mesh(new RoundedBoxGeometry(CW, CH, TH, 2, .012), [M.wood, M.wood, M.wood, M.wood, M.front, M.wood]); fp.position.set(0, CH / 2 + .06, CD / 2 - TH / 2); sides.f.add(fp);
    const bp = mesh(new RoundedBoxGeometry(CW, CH, TH, 2, .012), M.wood); bp.position.set(0, CH / 2 + .06, -CD / 2 + TH / 2); sides.b.add(bp);
    const lp = mesh(new RoundedBoxGeometry(TH, CH, CD - TH * 2, 2, .012), M.wood); lp.position.set(-CW / 2 + TH / 2, CH / 2 + .06, 0); sides.l.add(lp);
    const rp = mesh(new RoundedBoxGeometry(TH, CH, CD - TH * 2, 2, .012), M.wood); rp.position.set(CW / 2 - TH / 2, CH / 2 + .06, 0); sides.r.add(rp);
    const dp = mesh(new THREE.BoxGeometry(CW - TH * 2, TH, CD - TH * 2), M.inner); dp.position.set(0, .06 + TH / 2, 0); sides.d.add(dp);
    [-1, 1].forEach(s => { const run = mesh(new RoundedBoxGeometry(.12, .07, CD + .08, 2, .02), M.dark); run.position.set(s * (CW / 2 - .16), .035, 0); sides.d.add(run); });
    // латунные уголки и ручки
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => { const c = mesh(new THREE.BoxGeometry(.07, CH * .98, .07), M.brass); c.position.set(sx * (CW / 2 - .01), CH / 2 + .06, sz * (CD / 2 - .01)); c.scale.set(.5, 1, .5); (sz > 0 ? sides.f : sides.b).add(c); });
    [-1, 1].forEach(s => { const hd = mesh(new THREE.TorusGeometry(.06, .012, 8, 20, Math.PI), M.brass); hd.rotation.set(0, Math.PI / 2, Math.PI); hd.position.set(s * (CW / 2 + .02), CH * .7, 0); (s < 0 ? sides.l : sides.r).add(hd); });
    g.userData.sides = sides;
  });
  // 1 — Wieko: купольная крышка на петлях (pivot у задней кромки), табличка «GROTESTRAAT 127»
  L(g => {
    const pivot = new THREE.Group(); g.add(pivot); pivot.position.set(0, CH + .06, -CD / 2);
    const dome = new THREE.Group(); dome.position.z = CD / 2; pivot.add(dome);
    const R = CD / 2;
    const shell = mesh(new THREE.CylinderGeometry(R, R, CW, 40, 1, true, 0, Math.PI), [M.wood]); shell.material = M.wood; shell.rotation.z = Math.PI / 2; shell.scale.set(.55, 1, 1); dome.add(shell);
    const inner = mesh(new THREE.CylinderGeometry(R * .97, R * .97, CW * .99, 40, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#3a2412', side: THREE.BackSide, roughness: 1, emissive: '#ffb04a', emissiveIntensity: 0 })); inner.rotation.z = Math.PI / 2; inner.scale.set(.55, 1, 1); dome.add(inner);
    g.userData.innerMat = inner.material;
    [-1, 1].forEach(s => { const cap = mesh(new THREE.CircleGeometry(R, 40, 0, Math.PI), M.wood); cap.rotation.set(0, s * Math.PI / 2, 0); cap.position.x = s * CW / 2; cap.scale.set(1, .55, 1); cap.rotation.z = 0; dome.add(cap); });
    [-.42, .42].forEach(x => { const band = mesh(new THREE.TorusGeometry(R * 1.005, .012, 6, 40, Math.PI), M.brass); band.rotation.y = Math.PI / 2; band.scale.set(1, .552, 1); band.position.x = x; dome.add(band); });
    const rim = mesh(new RoundedBoxGeometry(CW + .02, .05, CD + .02, 2, .015), M.dark); rim.position.y = .0; dome.add(rim);
    const pl = mesh(new THREE.PlaneGeometry(.52, .13), M.plate, false); pl.position.set(0, R * .55 + .004, 0); pl.rotation.x = -Math.PI / 2; dome.add(pl);
    [-.45, .45].forEach(x => { const h = mesh(new THREE.CylinderGeometry(.022, .022, .14, 12), M.brass); h.rotation.z = Math.PI / 2; h.position.set(x, 0, 0); pivot.add(h); });
    g.userData = { ...g.userData, pivot, plate: M.plate };
  });
  // 2 — Zamek: латунный замок-сердце с защёлкой
  L(g => {
    const hs = new THREE.ExtrudeGeometry(heartShape(.07), { depth: .025, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 3, curveSegments: 18 }); hs.center();
    const heart = new THREE.Group(); const hb = mesh(hs, M.brass); heart.add(hb);
    const hr = mesh(new THREE.ExtrudeGeometry(heartShape(.045), { depth: .01, bevelEnabled: false, curveSegments: 18 }), M.heart); hr.geometry.center(); hr.position.z = .022; heart.add(hr);
    const key = mesh(new THREE.CylinderGeometry(.008, .008, .02, 8), M.dark); key.rotation.x = Math.PI / 2; key.position.set(0, -.01, .03); heart.add(key);
    heart.position.set(0, CH * .78 + .06, CD / 2 + .025); g.add(heart);
    const hasp = mesh(new RoundedBoxGeometry(.05, .14, .015, 2, .006), M.brass); hasp.position.set(0, CH + .06 + .03, CD / 2 + .02); g.add(hasp);
    g.userData = { heart, hasp };
  });
  // 3..8 — Vakken: открытые лотки из еловых дощечек + продукты
  const tray = (g) => {
    g.userData.big = true;
    const t = new THREE.Group(), w = CELL.w, d = CELL.d, h = CELL.h, th = .016;
    const bot = mesh(new THREE.BoxGeometry(w, th, d), M.felt); bot.position.y = th / 2; t.add(bot);
    [[0, d / 2], [0, -d / 2]].forEach(([x, z]) => { const p = mesh(new THREE.BoxGeometry(w, h, th), M.wood); p.position.set(x, h / 2, z); t.add(p); });
    [[w / 2, 0], [-w / 2, 0]].forEach(([x, z]) => { const p = mesh(new THREE.BoxGeometry(th, h, d), M.wood); p.position.set(x, h / 2, z); t.add(p); });
    g.add(t); return t;
  };
  // pieczywo
  L(g => { tray(g);
    const loaf = mesh(new THREE.SphereGeometry(.085, Q.hi ? 28 : 16, Q.hi ? 18 : 10), M.crust); loaf.scale.set(1, .62, 1.1); loaf.position.set(-.06, .07, -.03); g.add(loaf);
    for (let k = 0; k < 3; k++) { const cut = mesh(new THREE.BoxGeometry(.11, .006, .008), M.crust2, false); cut.position.set(-.06, .118, -.07 + k * .04); cut.rotation.y = .4; g.add(cut); }
    for (let s = 0; s < 3; s++) { const pts = []; for (let j = 0; j < 14; j++) { const t = j / 13; pts.push(V(.03 + Math.sin(t * Math.PI * 4 + s * 2.1) * .018 + (s - 1) * .012, .055 + Math.cos(t * Math.PI * 4 + s * 2.1) * .012, -.13 + t * .26)); }
      g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .026 - s * .002, 10), M.crust2)); }
    g.children.slice(-3).forEach(m => m.position.x = .07);
  });
  // wędliny
  L(g => { tray(g);
    [[-.06, .05, .0], [.04, .085, .03]].forEach(([x, y, z], k) => { const r = mesh(new THREE.TorusGeometry(.085, .022, Q.hi ? 14 : 8, Q.hi ? 40 : 20, Math.PI * 2), M.sausage); r.rotation.x = -Math.PI / 2; r.rotation.z = k * 1.2; r.position.set(x, y, z); g.add(r); });
    g.add(inst(new THREE.CylinderGeometry(.008, .008, .2, 8), M.kab, 7, (i, d) => { d.position.set(-.1 + i * .028, .03, .1); d.rotation.set(Math.PI / 2, 0, (rnd() - .5) * .2); }));
  });
  // nabiał
  L(g => { tray(g);
    const tw = mesh(new RoundedBoxGeometry(.11, .06, .08, 3, .015), M.paper); tw.position.set(-.08, .045, -.06); tw.rotation.y = .2; g.add(tw);
    const tw2 = mesh(new RoundedBoxGeometry(.11, .06, .08, 3, .015), M.paper); tw2.position.set(-.07, .045, .06); tw2.rotation.y = -.15; g.add(tw2);
    const ch = mesh(new THREE.CylinderGeometry(.06, .06, .05, 3, 1, false, 0, Math.PI * 2), M.cheese); ch.position.set(.03, .04, .08); ch.rotation.y = .5; g.add(ch);
    const bt = mesh(lathe([[0, 0], [.032, 0], [.034, .01], [.034, .11], [.02, .14], [.014, .17], [.015, .18], [0, .18]], Q.hi ? 24 : 12), M.milk); bt.position.set(.1, .015, -.05); g.add(bt);
    const cp = mesh(new THREE.CylinderGeometry(.016, .016, .015, 12), M.cap); cp.position.set(.1, .2, -.05); g.add(cp);
  });
  // ziemniaki
  L(g => { tray(g);
    const geo = new THREE.IcosahedronGeometry(.04, 2), a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), n = 1 + Math.sin(x * 60) * .06 + Math.cos(y * 50 + z * 40) * .05; a.setXYZ(i, x * n * 1.25, y * n * .85, z * n); }
    geo.computeVertexNormals();
    const n = Math.round(14 * S + 4);
    g.add(inst(geo, M.potato, n, (i, d) => { d.position.set(-.15 + (i % 4) * .095 + (rnd() - .5) * .02, .05 + Math.floor(i / 8) * .045, -.12 + (Math.floor(i / 4) % 2) * .11 + (i >= 8 ? .05 : 0) + (rnd() - .5) * .03); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.scale.setScalar(.8 + rnd() * .4); }));
  });
  // słodycze: конфеты в обёртках (цилиндр + «хвостики»)
  L(g => { tray(g);
    const n = Math.round(12 * S + 4), cols = ['#b8321f', '#d4a23a', '#e0533a', '#f1e8d5', '#2f6b4a', '#a9bcc2'];
    const body = new THREE.CapsuleGeometry(.022, .04, 4, 10); body.rotateZ(Math.PI / 2);
    const tail = new THREE.ConeGeometry(.02, .03, 8); tail.rotateZ(Math.PI / 2);
    const P = []; for (let i = 0; i < n; i++) P.push({ x: -.15 + (i % 4) * .1, y: .035 + Math.floor(i / 8) * .04, z: -.11 + (Math.floor(i / 4) % 2) * .1 + (i >= 8 ? .06 : 0), r: rnd() * 3 });
    g.add(inst(body, M.candy, n, (i, d) => { d.position.set(P[i].x, P[i].y, P[i].z); d.rotation.y = P[i].r; }, cols));
    [-1, 1].forEach(s => g.add(inst(tail, M.candy, n, (i, d) => { d.position.set(P[i].x + Math.cos(P[i].r) * s * .055, P[i].y, P[i].z - Math.sin(P[i].r) * s * .055); d.rotation.set(0, P[i].r, s > 0 ? 0 : Math.PI); }, cols)));
  });
  // kosmetyki: флаконы и баночка без надписей
  L(g => { tray(g);
    const fl = lathe([[0, 0], [.03, 0], [.032, .01], [.032, .12], [.016, .14], [.012, .16], [0, .16]], Q.hi ? 24 : 12);
    [[-.09, -.05, '#f4efe6'], [-.02, .06, '#e8c8c0'], [.05, -.06, '#cfe0e4']].forEach(([x, z, c]) => { const m = mesh(fl, M.cosm.clone()); m.material.color.set(c); m.position.set(x, .015, z); g.add(m);
      const cp = mesh(new THREE.CylinderGeometry(.013, .013, .03, 12), M.cap); cp.position.set(x, .19, z); g.add(cp); });
    const jar = mesh(new THREE.CylinderGeometry(.05, .05, .05, Q.hi ? 28 : 14), M.cosm); jar.position.set(.11, .04, .07); g.add(jar);
    const lid = mesh(new THREE.CylinderGeometry(.052, .052, .018, Q.hi ? 28 : 14), M.cap); lid.position.set(.11, .074, .07); g.add(lid);
  });
  return { layers, M };
}

/* ── сцена ── */
export function initSkrzynia(root, mode = 'scroll') {
  const cv = root.querySelector('.k3-cv'); if (!cv) return;
  const mob = matchMedia('(max-width: 760px)').matches || matchMedia('(pointer:coarse)').matches, RM = !!JN.RM, SCROLL = mode === 'scroll';
  const Q = { hi: !mob, dpr: Math.min(devicePixelRatio || 1, mob ? 1.25 : 1.75) };
  let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: !mob, powerPreference: 'high-performance', alpha: false }); if (!R.capabilities.isWebGL2) throw 0; }
  catch (e) { (root.closest('.k3') || root).classList.add('no-gl'); return; }
  R.setPixelRatio(Q.dpr); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; R.outputColorSpace = THREE.SRGBColorSpace;
  R.shadowMap.enabled = Q.hi; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const BG = '#12261E';
  const S = new THREE.Scene(); S.background = new THREE.Color(BG); S.fog = new THREE.FogExp2(BG, .075);
  const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .4;
  const C = new THREE.PerspectiveCamera(34, 1, .05, 60);
  S.add(new THREE.HemisphereLight('#ffe6b8', '#12261e', .7));
  const key = new THREE.DirectionalLight('#ffd9a0', 2.4); key.position.set(2.2, 4.5, 3); key.castShadow = Q.hi; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -1.5, near: .5, far: 14 }); key.shadow.bias = -.0005; key.shadow.normalBias = .02; S.add(key);
  const rim = new THREE.DirectionalLight('#a9bcc2', 1.1); rim.position.set(-3, 2.4, -3); S.add(rim);
  const glow = new THREE.PointLight('#ffb04a', 0, 3.2, 1.6); glow.position.set(0, .7, 0); S.add(glow);
  const floorT = tex(512, 512, (x, w, h) => grain(x, w, h, '#2b2622', 'rgba(0,0,0,.35)', 90), [6, 6]);
  const floor = mesh(new THREE.PlaneGeometry(40, 40), std({ map: floorT, roughness: .9, color: '#6b5a4e' }), false); floor.rotation.x = -Math.PI / 2; S.add(floor);
  const blob = mesh(new THREE.PlaneGeometry(2.8, 1.9), new THREE.MeshBasicMaterial({ map: tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false }), false);
  blob.rotation.x = -Math.PI / 2; blob.position.y = .002; S.add(blob);
  // пылинки «клада» (золотые искры над открытым сундуком)
  const nD = Q.hi ? 160 : 60, dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#f2c46a', size: Q.hi ? .018 : .025, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  const dp = new Float32Array(nD * 3), dseed = []; for (let i = 0; i < nD; i++) dseed.push([rnd() * 6.28, rnd(), rnd() * .6 + .1]); dust.geometry.setAttribute('position', new THREE.BufferAttribute(dp, 3)); S.add(dust);

  const world = new THREE.Group(); S.add(world);
  const { layers, M } = buildChest(Q); layers.forEach(l => world.add(l));
  layers.forEach(layer => { const seen = new Map(), mats = [];
    layer.traverse(o => { if (!o.material) return; const one = m => { if (!seen.has(m)) { const c = m.clone(); seen.set(m, c); mats.push({ m: c, c: c.color.clone(), e: c.emissive ? c.emissive.clone() : null }); } return seen.get(m); };
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); });
    layer.userData.mats = mats; layer.userData.dim = 0; });
  const innerMat = layers[0].userData.mats.find(q => q.m.emissiveIntensity !== undefined && !q.m.map && q.m.roughness === .9);
  const lidInner = layers[1].userData.mats.find(q => q.m.side === THREE.BackSide);
  const plateMat = layers[1].userData.mats.find(q => q.m.emissiveMap);

  // позы: покой (в сундуке) и разлёт
  const cx = [-1, 0, 1].map(k => k * (CELL.w + .02)), cz = [-(CELL.d / 2 + .02), CELL.d / 2 + .02];
  const REST = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) REST.push(V(cx[c], .06 + TH + .2, cz[r]));
  const EXP = [V(0, 0, 0), V(0, 1.05, -.75), V(0, .25, .75), V(-1.15, 1.6, -.2), V(0, 1.72, -.3), V(1.15, 1.6, -.2), V(-1.25, .98, .42), V(0, 1.06, .5), V(1.25, .98, .42)];
  const ANCH = [V(0, .3, .4), V(.3, .2, .2), V(.06, .45, .02), ...Array.from({ length: 6 }, () => V(CELL.w / 2, .08, 0))];
  const LABMAP = [3, 4, 5, 6, 7, 8, 1, 2];   // выноски: 6 категорий, Deksel, Slot
  const FOC = [3, 4, 5, 6, 7, 8];
  let W = 1, H = 1;
  const port = () => W / H < .8;
  const wide = () => { const a = W / H; return a < .6 ? 1.9 : a < .8 ? 1.55 : a < 1.2 ? 1.3 : a < 1.5 ? 1.1 : 1; };
  function camKeys() {
    const k = wide(), lx = port() ? 0 : .35, ks = [
      { p: 0, pos: V(1.6 - lx, 1.05, 3.6 * k), look: V(lx * .9, port() ? .7 : .42, 0) }, { p: .05, pos: V(1.5 - lx, 1.0, 3.4 * k), look: V(lx * .9, port() ? .7 : .42, 0) },
      { p: .13, pos: V(.5, .75, 2.4 * k), look: V(0, .55, 0) },                          // крупно на замок
      { p: .21, pos: V(-.9, 2.0, 2.6 * k), look: V(0, .55, 0) },                         // заглянуть внутрь
      { p: .33, pos: V(0, 2.0, 6.0 * k), look: V(0, 1.05, 0) }];                        // разлёт целиком
    FOC.forEach((li, r) => { const e = EXP[li], t = .37 + (r + .5) * .06, s = e.x > .1 ? 1 : e.x < -.1 ? -1 : 0;
      ks.push({ p: t, pos: V(e.x + s * .3 + (s ? 0 : .25), e.y + (port() ? 1.25 : .85), e.z + (port() ? 1.45 : 1.05) * (k > 1.2 ? 1.15 : 1)), look: V(e.x, e.y + .04, e.z) }); });
    ks.push({ p: .76, pos: V(0, 2.2, 5.6 * k), look: V(0, 1.0, 0) }, { p: .88, pos: V(-1.2, 1.5, 3.4 * k), look: V(0, .55, 0) }, { p: .95, pos: V(0, 2.1, 2.3 * k), look: V(0, .75, 0) }, { p: 1, pos: V(.2, 1.7, 2.9 * k), look: V(0, .6, 0) });
    return ks;
  }
  let KEYS = [];
  function camAt(p) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++) if (p >= KEYS[i].p && p <= KEYS[i + 1].p) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = ss((p - a.p) / ((b.p - a.p) || 1));
    return { pos: a.pos.clone().lerp(b.pos, t), look: a.look.clone().lerp(b.look, t) };
  }
  const focusAt = p => (p < .37 || p >= .73) ? -1 : FOC[clamp(Math.floor((p - .37) / .06), 0, 5)];
  const explodeAt = (p, i) => { const d = i >= 3 ? (i - 3) * .01 : 0; return span(p, .21 + d, .31 + d) * (1 - span(p, .74 + d * .6, .83 + d * .6)); };
  const lidOpenAt = p => SCROLL ? span(p, .11, .2) * (1 - span(p, .84, .91)) : 1;

  // postFX: bloom + grade (виньетка, зерно, тёплая цветокоррекция, волна света)
  let comp = null, grade = null, bloom = null;
  if (Q.hi) try {
    comp = new EffectComposer(R); comp.addPass(new RenderPass(S, C));
    bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), .3, .6, .85); comp.addPass(bloom);
    comp.addPass(new OutputPass());
    grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uWave: { value: -1 }, uRes: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime,uWave;uniform vec2 uRes;varying vec2 vUv;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 q=vUv-.5;q.x*=uRes.x/uRes.y;float d=length(q);
          c.rgb*=mix(.55,1.,smoothstep(.95,.2,d));
          c.rgb=mix(c.rgb,c.rgb*vec3(1.07,1.,.9),.4);
          float w=uWave<0.?0.:exp(-pow((vUv.x*.6+vUv.y*.4-uWave*1.6+.25)*7.,2.))*.24;c.rgb+=w*vec3(1.,.8,.42);
          c.rgb+=(h(vUv*uRes+uTime)-.5)*.045;gl_FragColor=c;}` });
    comp.addPass(grade);
  } catch (e) { comp = null; }
  function size() { W = cv.clientWidth || 1; H = cv.clientHeight || 1; R.setSize(W, H, false); C.aspect = W / H; C.updateProjectionMatrix(); if (comp) { comp.setSize(W, H); comp.setPixelRatio(Q.dpr); } if (grade) grade.uniforms.uRes.value.set(W, H); KEYS = camKeys(); }
  addEventListener('resize', size); size();

  // DOM
  const labs = SCROLL ? [...root.querySelectorAll('.klab')] : [];
  const svg = root.querySelector('.k3-lines'), lines = [];
  if (svg) labs.forEach(() => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 3.5); svg.append(l, c); lines.push([l, c]); });
  const head = root.querySelector('.k3-head'), panel = root.querySelector('.k3-panel'), end = root.querySelector('.k3-end'), prog = [...root.querySelectorAll('.kp-sl i')];
  const kpN = root.querySelector('[data-kp-n]'), kpT = root.querySelector('[data-kp-t]'), kpD = root.querySelector('[data-kp-d]');
  const endH = end && end.querySelector('.sc');
  const sec = root.closest('section') || root;
  const sTop = () => sec.getBoundingClientRect().top + scrollY;
  const goLayer = li => { const r = FOC.indexOf(li); let p = r >= 0 ? .37 + (r + .5) * .06 : .3; const y = sTop() + p * (sec.offsetHeight - innerHeight); JN.lenis ? JN.lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' }); };
  labs.forEach((b, k) => { b.addEventListener('click', () => goLayer(LABMAP[k])); b.addEventListener('mouseenter', () => hoverDom = LABMAP[k]); b.addEventListener('mouseleave', () => hoverDom = -1); });
  let hoverDom = -1;

  // пружины и курсор (аддитивно поверх позы)
  const spr = layers.map(() => ({ x: 0, v: 0 })), tilt = { x: 0, y: 0, vx: 0, vy: 0 };
  const mouse = new THREE.Vector2(9, 9), ray = new THREE.Raycaster(); let hover = -1, mx = .5, my = .5;
  const pointerEl = SCROLL ? root : (root.closest('section') || root);
  pointerEl.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; mouse.set(mx * 2 - 1, -(my * 2 - 1)); });
  pointerEl.addEventListener('pointerleave', () => { mouse.set(9, 9); hover = -1; JN.cursorLabel && JN.cursorLabel(null); });
  const boxes = layers.map(() => new THREE.Box3());
  function pick() {
    if (mouse.x > 5) return -1; ray.setFromCamera(mouse, C); let best = -1, bd = 1e9; const hit = new THREE.Vector3();
    layers.forEach((l, i) => { if (i === 0) return; boxes[i].setFromObject(l).expandByScalar(.01); if (ray.ray.intersectBox(boxes[i], hit)) { const d = hit.distanceTo(C.position); if (d < bd) { bd = d; best = i; } } });
    return best;
  }
  cv.addEventListener('click', () => { if (SCROLL && hover >= 3) goLayer(hover); });

  // ── shelf: фильтр подсвечивает отсек, добавленный товар падает в отсек ──
  const CATI = { brood: 3, wedliny: 4, nabial: 5, ziemniaki: 6, slodycze: 7, kosmetyki: 8 };
  let shelfFocus = -1; const drops = [];
  const dropGeo = { 3: new THREE.SphereGeometry(.05, 14, 10), 4: new THREE.TorusGeometry(.045, .014, 8, 18), 5: new RoundedBoxGeometry(.07, .045, .05, 2, .01), 6: new THREE.SphereGeometry(.035, 12, 8), 7: new THREE.CapsuleGeometry(.018, .03, 4, 8), 8: new THREE.CylinderGeometry(.022, .022, .08, 12) };
  const dropMat = { 3: M.crust, 4: M.sausage, 5: M.paper, 6: M.potato, 7: new THREE.MeshPhysicalMaterial({ color: '#b8321f', clearcoat: 1, roughness: .2 }), 8: M.cosm };
  if (!SCROLL) {
    addEventListener('jn:filter', e => { shelfFocus = CATI[e.detail] || -1; });
    addEventListener('jn:add', e => { const li = CATI[e.detail]; if (!li) return; const m = mesh(dropGeo[li], dropMat[li]); const L = layers[li];
      const lp = V((rnd() - .5) * CELL.w * .6, .9, (rnd() - .5) * CELL.d * .5); m.position.copy(lp); L.add(m); drops.push({ m, vy: 0, rest: .12 + rnd() * .05, done: false }); if (drops.length > 24) { const o = drops.shift(); o.m.parent && o.m.parent.remove(o.m); } });
  }

  const P0 = JN.Q && JN.Q.get('p'); const frozen = P0 != null && SCROLL;
  function progress() { if (!SCROLL) return 0; const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, sec.offsetHeight - innerHeight)); }
  let lastR = 0, ps = frozen ? +P0 : progress(), vis = true, last = performance.now(), clock = 0, lastF = -2, slowT = 0, fastT = 0, fAmt = 0, endOn = false;
  new IntersectionObserver(([e]) => vis = e.isIntersecting, { rootMargin: '15% 0px' }).observe(root);
  const tmp = new THREE.Vector3();

  function pose(p, dt) {
    const f = SCROLL ? focusAt(p) : shelfFocus, kf = frozen || RM ? 1 : 1 - Math.exp(-6 * dt);
    fAmt += ((f >= 0 ? 1 : 0) - fAmt) * kf;
    const open = lidOpenAt(p);
    layers.forEach((L, i) => {
      const e = SCROLL ? explodeAt(p, i) : 0;
      L.userData.f = (L.userData.f || 0) + ((i === f ? 1 : 0) - (L.userData.f || 0)) * kf;
      tmp.copy(REST[i]).lerp(EXP[i], e);
      if (i >= 3) tmp.y += (SCROLL ? 0 : .05) + L.userData.f * (SCROLL ? .06 : .22);
      tmp.y += spr[i].x;
      L.position.copy(tmp);
      L.rotation.y = i >= 3 ? e * ((i % 2) ? .25 : -.25) + L.userData.f * Math.sin(clock * .7) * .2 : 0;
      L.scale.setScalar(i >= 3 ? 1 + e * .25 + L.userData.f * .12 : 1);
      if (i === 0) { const sd = L.userData.sides, o = e * .22; sd.f.position.z = o * 1.6; sd.b.position.z = -o; sd.l.position.x = -o * 1.2; sd.r.position.x = o * 1.2; sd.d.position.y = -o * .1; }
      const dim = fAmt * (1 - L.userData.f) * .62;
      if (Math.abs(dim - L.userData.dim) > .002) { L.userData.dim = dim; L.userData.mats.forEach(q => { q.m.color.copy(q.c).multiplyScalar(1 - dim); if (q.e) q.m.emissive.copy(q.e).multiplyScalar(1 - dim); }); }
    });
    // крышка: открывается на петлях; в разлёте поднимается назад
    const lid = layers[1].userData;
    lid.pivot.rotation.x = -1.95 * open + (SCROLL ? explodeAt(p, 1) * .6 : 0);
    // замок: сердце проворачивается, защёлка поднимается
    const lk = layers[2].userData, turn = SCROLL ? span(p, .05, .12) * (1 - span(p, .9, .95)) : 1;
    lk.heart.rotation.z = turn * Math.PI * 2; lk.hasp.position.y = CH + .09 + turn * .08; lk.hasp.rotation.x = -turn * 1.2;
    // свет клада изнутри
    const gl = open * (SCROLL ? 1 - span(p, .3, .4) * .5 : .7);
    glow.intensity = (Q.hi ? 2.4 : 1.6) * gl; glow.position.set(0, .45 + (SCROLL ? explodeAt(p, 4) * .9 : 0), 0);
    if (innerMat) innerMat.m.emissiveIntensity = gl * .5; if (lidInner) lidInner.m.emissiveIntensity = gl * .35;
    dust.material.opacity = gl * .85;
    const pa = dust.geometry.attributes.position.array;
    for (let i = 0; i < nD; i++) { const [a, r0, sp] = dseed[i], t = (clock * sp * .25 + r0) % 1; pa[i * 3] = Math.cos(a + t * 2) * (.2 + r0 * .45); pa[i * 3 + 1] = .4 + t * 1.3; pa[i * 3 + 2] = Math.sin(a + t * 2) * (.12 + r0 * .3); }
    dust.geometry.attributes.position.needsUpdate = true;
    // финал: табличка светится, волна света
    const fin = SCROLL ? span(p, .91, 1) : 0;
    if (plateMat) plateMat.m.emissiveIntensity = SCROLL ? Math.sin(fin * Math.PI) * .9 + fin * .25 : .15;
    if (grade) grade.uniforms.uWave.value = SCROLL && p > .91 ? fin : -1;
    if (bloom) bloom.strength = .25 + gl * .35 + (SCROLL ? Math.sin(fin * Math.PI) * .4 : 0);
    if (SCROLL) { const c = camAt(p); C.position.copy(c.pos); C.lookAt(c.look); }
    else { const a = RM ? .5 : .5 + Math.sin(clock * .12) * .55, k = wide(), bd = 3.2 * k; C.position.set(Math.sin(a) * bd, 1.9, Math.cos(a) * bd); C.lookAt(0, .45, 0); }
    return { f };
  }

  function labels(p, st) {
    if (!SCROLL) return;
    if (head) head.style.opacity = String(1 - span(p, .1, .17));
    const eo = p > .9;
    if (end && eo !== endOn) { endOn = eo; end.classList.toggle('is-on', eo); if (endH && JN.scieg) JN.scieg(endH, eo, !eo); }
    const show = span(p, .27, .33) * (1 - span(p, .74, .78));
    const fr = FOC.indexOf(st.f);
    prog.forEach((s, k) => s.classList.toggle('on', fr >= k));
    if (panel) panel.classList.toggle('is-on', st.f >= 0);
    if (st.f !== lastF) { lastF = st.f; const k = LABMAP.indexOf(st.f); if (k >= 0 && labs[k]) { kpN.textContent = '0' + (fr + 1) + ' / 06'; kpT.textContent = labs[k].querySelector('b').textContent; kpD.textContent = labs[k].querySelectorAll('span')[1].textContent; } }
    if (!labs.length || getComputedStyle(labs[0].parentElement).display === 'none') return;
    const pts = labs.map((_, k) => { const L = layers[LABMAP[k]]; tmp.copy(ANCH[LABMAP[k]]); L.localToWorld(tmp); tmp.project(C); const x = (tmp.x * .5 + .5) * W; return { k, x, y: (-tmp.y * .5 + .5) * H, left: x < W * .5 }; });
    ['L', 'R'].forEach(sd => {
      const col = pts.filter(q => (sd === 'L') === q.left).sort((a, b) => a.y - b.y); let minY = 110;
      col.forEach(q => { q.ly = Math.max(minY, Math.min(H - 150, q.y - 30)); minY = q.ly + 74; });
      for (let k = col.length - 1, maxY = H - 150; k >= 0; k--) { col[k].ly = Math.min(col[k].ly, maxY); maxY = col[k].ly - 74; }
    });
    pts.forEach(q => {
      const el = labs[q.k], lx = q.left ? Math.max(16, Math.min(W * .3, q.x - 300)) : Math.min(W - 236, Math.max(W * .68, q.x + 120));
      const li = LABMAP[q.k], off = st.f >= 0 && st.f !== li, o = off ? 0 : show;
      el.style.transform = `translate(${lx.toFixed(1)}px,${q.ly.toFixed(1)}px)`; el.style.opacity = o.toFixed(3); el.style.pointerEvents = o > .3 ? 'auto' : 'none';
      el.classList.toggle('is-focus', st.f === li || hoverDom === li || hover === li);
      const [ln, c] = lines[q.k], ax = q.left ? lx + 220 : lx, ay = q.ly + 24;
      ln.setAttribute('x1', ax); ln.setAttribute('y1', ay); ln.setAttribute('x2', q.x); ln.setAttribute('y2', q.y); ln.style.opacity = (o * .85).toFixed(3);
      c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); c.style.opacity = o.toFixed(3);
    });
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const idle = SCROLL && Math.abs((frozen ? +P0 : progress()) - ps) < 1e-4 && hover < 0 && hoverDom < 0 && spr.every(q => Math.abs(q.v) < 1e-3) && fAmt < .01 && lidOpenAt(ps) < .01;
    if (idle && now - lastR < 32) return; lastR = now;   // в покое — 30 fps
    const dtr = (now - last) / 1000, dt = Math.max(0, Math.min(.05, dtr)); last = now;
    if (!vis || document.hidden) return;
    if (dtr > 1 / 28 && !idle) { slowT += dtr; fastT = 0; if (slowT > 1 && Q.dpr > .9) { Q.dpr = Math.max(.9, Q.dpr - .12); R.setPixelRatio(Q.dpr); size(); slowT = 0; } }
    else { fastT += dtr; slowT = 0; if (fastT > 4 && Q.dpr < Math.min(devicePixelRatio || 1, mob ? 1.25 : 1.75)) { Q.dpr = Math.min(Q.dpr + .06, mob ? 1.25 : 1.75); R.setPixelRatio(Q.dpr); size(); fastT = 0; } }
    if (!frozen && !RM) clock += dt;
    const target = frozen ? +P0 : progress();
    ps += (target - ps) * (frozen || RM ? 1 : 1 - Math.exp(-5 * dt));
    hover = RM ? -1 : pick();
    layers.forEach((_, i) => { const s = spr[i], goal = (i === hover || i === hoverDom) && i >= 3 ? .07 : 0; s.v += ((goal - s.x) * 190 - s.v * 19) * dt; s.x += s.v * dt; });
    const tx = mouse.x > 5 ? 0 : (my - .5) * .06, ty = mouse.x > 5 ? 0 : (mx - .5) * .14;
    tilt.vx += ((tx - tilt.x) * 38 - tilt.vx * 8.5) * dt; tilt.x += tilt.vx * dt; tilt.vy += ((ty - tilt.y) * 38 - tilt.vy * 8.5) * dt; tilt.y += tilt.vy * dt;
    world.rotation.x = RM ? 0 : tilt.x; world.rotation.y = RM ? 0 : tilt.y;
    world.position.y = RM || frozen ? 0 : Math.sin(clock * 1.1) * .01;
    if (hover >= 3) JN.cursorLabel && JN.cursorLabel('vak');
    for (const d of drops) { if (d.done) continue; d.vy -= 9.8 * dt; d.m.position.y += d.vy * dt; if (d.m.position.y < d.rest) { d.m.position.y = d.rest; d.vy = -d.vy * .35; if (Math.abs(d.vy) < .2) { d.vy = 0; d.done = true; } } }
    const st = pose(ps, dt);
    labels(ps, st);
    if (grade) grade.uniforms.uTime.value = frozen ? 1 : clock;
    if (comp) comp.render(); else R.render(S, C);
  }
  requestAnimationFrame(frame);
  root.classList.add('gl-ok');
  JN.skrzynia = JN.skrzynia || []; JN.skrzynia.push({ mode, get p() { return ps; }, dbg: () => ({ cam: C.position.toArray().map(v => +v.toFixed(2)), layers: layers.map(l => l.position.toArray().map(v => +v.toFixed(3))) }) });
}
