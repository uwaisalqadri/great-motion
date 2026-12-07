import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite, sparks } from './props.js';
import { kf, lerp, easeOut, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 37.06;
export const FADES = [[36.7, 37.0, 37.06, 37.07]];
export const STARTS = [0.6, 4.7, 7.75, 9.9, 11.6, 13.35, 15.0, 16.7, 18.2, 20.1, 21.6, 23.25, 26.4, 28.9, 32.3, 34.5];

const punch = (t, at, len = 0.35) => (t >= at && t < at + len ? 1 - (t - at) / len : 0);
const hits = (t, at, len = 0.35) => at.reduce((s, a) => s + punch(t, a, len), 0);

const mats = new Map();
const M = (c, e = 0, o = {}) => {
  const k = `${c}|${e}|${JSON.stringify(o)}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: e ? c : 0x000000, emissiveIntensity: e, ...o }));
  return mats.get(k);
};
const sh = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const B = (w, h, d, c, p = [0, 0, 0], r = [0, 0, 0], e = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c, e)); m.position.set(...p); m.rotation.set(...r); return sh(m); };
const Ball = (rad, c, p = [0, 0, 0], e = 0, s = [1, 1, 1]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 24, 16), M(c, e)); m.position.set(...p); m.scale.set(...s); return sh(m); };
const Cyl = (r1, r2, h, c, p = [0, 0, 0], r = [0, 0, 0], e = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 24), M(c, e)); m.position.set(...p); m.rotation.set(...r); return sh(m); };
const Torus = (R, t, c, p = [0, 0, 0], r = [0, 0, 0], e = 0) => { const m = new THREE.Mesh(new THREE.TorusGeometry(R, t, 12, 40), M(c, e)); m.position.set(...p); m.rotation.set(...r); return sh(m); };
const G = (...kids) => { const g = new THREE.Group(); kids.forEach(k => g.add(k)); return g; };

const SKY = {
  day: [0x2b78d6, 0x5b9fea, 0x92c3f2, 0xa9cdf1],
  club: [0x12030a, 0x2a0610, 0x6a1a10, 0x1c0806],
  night: [0x060a20, 0x101a40, 0x2a3460, 0x141a30],
  neon: [0x0a0418, 0x20083a, 0x5a1a7a, 0x0e0820],
  studio: [0x6a6d70, 0x8a8c8e, 0xb4b6b8, 0x8a8c8e],
  white: [0xd8d6d0, 0xe8e6e0, 0xf4f2ec, 0xd8d4cc],
  warm: [0x8a6a4a, 0xb89a72, 0xd8c09a, 0x7a3a30],
  stage: [0x0a0404, 0x200808, 0x501010, 0x160808],
};
function sky(scene, k, dim = 1) {
  const u = scene.userData.sky.material.uniforms;
  [u.top, u.mid, u.horizon, u.floorC].forEach((x, i) => x.value.set(SKY[k][i]));
  scene.userData.key.intensity *= dim;
}
const floor = (c, size = 30, e = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), M(c, e)); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; };
const light = (scene, c, i, p, d = 8) => { const l = new THREE.PointLight(c, i, d); l.position.set(...p); scene.add(l); return l; };

const ABIM = { hair: 'mop', glasses: 'round', shaved: true, top: 0x1a1a1d, pants: 0x2c2e30, chain: 0xd6d9de, grill: true };
const ABIM_J = { ...ABIM, top: 0x4b5a3c };
const KID = { top: 0xf2f2ee, pants: 0x7a7d84, shaved: true };
const KID_SWAG = { ...ABIM, hair: undefined, grill: false };
const CREW = { cap: 0x151518, top: 0x2b2b2e, pants: 0x18181a };
const CREW2 = { top: 0x3a3436, pants: 0x4a4a40, hair: 'buzz' };
const DULLA = { cap: 0x151518, top: 0x1c1c1e, pants: 0x6b6a5c };
const person = (scene, o, pos = [0, 0, 0], ry = 0) => { const h = makeHuman('street', o); h.root.position.set(...pos); h.root.rotation.y = ry; scene.add(h.root); return h; };

const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
const UP = { lSh: [0, 0, 2.7], rSh: [0, 0, -2.7], lEl: [0, 0, 0], rEl: [0, 0, 0] };
const SIT = { lHip: [-1.5, 0, 0.1], rHip: [-1.5, 0, -0.1], lKn: [1.5, 0, 0], rKn: [1.5, 0, 0], drop: -0.45 };
const pose = (h, ...ps) => h.setPose(Object.assign({}, STAND, ...ps));
const dance = (t, k = 0) => {
  const s = Math.sin(t * 7.5 + k);
  return { chest: [Math.abs(s) * 0.15, s * 0.15, 0], head: [Math.abs(s) * 0.25 - 0.05, 0, 0], lSh: [-0.8 + s * 0.5, 0, 0.5], rSh: [-0.8 - s * 0.5, 0, -0.5], lEl: [-1.5, 0, 0], rEl: [-1.5, 0, 0], drop: -Math.abs(s) * 0.04, lKn: [Math.max(0, s) * 0.3, 0, 0], rKn: [Math.max(0, -s) * 0.3, 0, 0] };
};
const walk = (t, a = 0.5) => {
  const s = Math.sin(t * 7);
  return { lHip: [s * a, 0, 0.07], rHip: [-s * a, 0, -0.07], lKn: [Math.max(0, -s) * a * 1.4, 0, 0], rKn: [Math.max(0, s) * a * 1.4, 0, 0], lSh: [-s * a * 0.7, 0, 0.12], rSh: [s * a * 0.7, 0, -0.12] };
};
const waddle = t => { const s = Math.sin(t * 6); return { lHip: [s * 0.25, 0, 0.35], rHip: [-s * 0.25, 0, -0.35], lKn: [0.35, 0, 0], rKn: [0.35, 0, 0], lSh: [-0.2, 0, 0.5], rSh: [-0.2, 0, -0.5], lEl: [-0.8, 0, 0], rEl: [-0.8, 0, 0], drop: -0.08, chest: [0.1, s * 0.1, 0] }; };
const rap = (h, t) => h.setMouth(0.25 + 0.25 * Math.sin(t * 19) * Math.sin(t * 7));

function shot(start, end, setup) {
  return {
    start, end,
    build: ({ makeStage }) => {
      const scene = makeStage({ shadowSize: 5 });
      const c = cam(34);
      const u = setup(scene, c);
      return { scene, camera: c, update: (lt, t) => u(t ?? start + lt) || { bloom: 0.45 } };
    },
  };
}
const look = (c, p, l, t = 0, amp = 0.6) => { const s = shake(t, amp); place(c, [p[0] + s[0], p[1] + s[1], p[2] + s[2]], l); };

function discoFloor(scene) {
  const tiles = [];
  const cols = [0xff2a6a, 0x2a8aff, 0xffcf4a, 0x7a2aff];
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.95), new THREE.MeshStandardMaterial({ color: 0x24100c, roughness: 0.4 }));
    m.position.set((i % 6) - 2.5, 0.02, Math.floor(i / 6) - 3.5); m.receiveShadow = true; scene.add(m); tiles.push(m);
  }
  const ball = Ball(0.4, 0xe6e8ee, [0, 3.6, -1], 0.2); ball.material = new THREE.MeshPhysicalMaterial({ color: 0xe6e8ee, metalness: 1, roughness: 0.1, flatShading: true }); ball.geometry = new THREE.IcosahedronGeometry(0.4, 1); scene.add(ball);
  const l1 = light(scene, 0xff3a8a, 12, [2, 3, 1]), l2 = light(scene, 0xff6a1f, 14, [0, 1.5, 2.5]);
  return t => {
    const beat = Math.floor(t * 4);
    tiles.forEach((m, i) => { const on = (i + beat) % 3 === 0; m.material.color.set(on ? cols[(i + beat) % 4] : 0x24100c); m.material.emissive.set(on ? cols[(i + beat) % 4] : 0); m.material.emissiveIntensity = on ? 0.9 : 0; });
    ball.rotation.y = t * 1.5;
    l1.position.x = Math.sin(t * 3) * 2.5; l1.color.set(cols[beat % 4]);
  };
}
const club = scene => { sky(scene, 'club', 0.35); return discoFloor(scene); };

const flames = (scene, xs, z = -2.5) => {
  const fl = xs.map((x, i) => { const g = G(Cyl(0, 0.25, 1, 0xff6a1f, [0, 0.5, 0], [0, 0, 0], 1.5), Cyl(0, 0.14, 0.7, 0xffd76a, [0, 0.38, 0.05], [0, 0, 0], 2)); g.position.set(x, 0, z); scene.add(g); return g; });
  return (t, burst = 0) => fl.forEach((g, i) => { g.scale.set(1, 1 + 0.25 * Math.sin(t * 13 + i * 2) + burst * 2.5, 1); });
};
const bubble = () => G(B(0.5, 0.3, 0.05, 0xf4f4f0, [0, 0, 0], [0, 0, 0], 0.3), B(0.12, 0.12, 0.05, 0xf4f4f0, [-0.14, -0.18, 0], [0, 0, 0.7], 0.3), B(0.3, 0.04, 0.06, 0x1a1a1c, [0, 0.04, 0]), B(0.2, 0.04, 0.06, 0x1a1a1c, [-0.05, -0.05, 0]));
const amp = (x, y = 0) => G(B(1.0, 1.4, 0.6, 0x141416, [x, 0.7 + y, -1.6]), Cyl(0.24, 0.24, 0.04, 0x3a3a3e, [x, 0.45 + y, -1.29], [Math.PI / 2, 0, 0]), Cyl(0.24, 0.24, 0.04, 0x3a3a3e, [x, 1.0 + y, -1.29], [Math.PI / 2, 0, 0]));
const guitar = () => G(B(0.42, 0.3, 0.08, 0xc8232c, [0, 0, 0]), B(0.75, 0.06, 0.04, 0x3a2418, [0.55, 0, 0]), B(0.14, 0.08, 0.04, 0x1a1a1c, [0.98, 0, 0]));
const rng = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);

// 1 calendar week in a hotel room
const Calendar = shot(0, 2.8, (scene, c) => {
  sky(scene, 'warm', 0.8);
  scene.add(floor(0x6a2a2a), B(8, 4, 0.2, 0xc8b48a, [0, 2, -2.2]));
  scene.add(B(2.0, 0.45, 2.3, 0xf2efe6, [0, 0.3, -0.9]), B(2.1, 1.0, 0.12, 0x5a3420, [0, 0.6, -2.05]), B(2.02, 0.08, 1.3, 0x9a2a30, [0, 0.56, -0.45]), B(0.6, 0.16, 0.4, 0xffffff, [-0.45, 0.6, -1.7]), B(0.6, 0.16, 0.4, 0xffffff, [0.45, 0.6, -1.7]));
  const win = B(1.4, 1.2, 0.05, 0x1a2450, [1.6, 2.1, -2.08]); scene.add(win);
  const cal = G(B(0.8, 0.95, 0.04, 0xf4f1e8), B(0.8, 0.22, 0.05, 0xc8232c, [0, 0.37, 0])); cal.position.set(-1.6, 2.1, -2.08); scene.add(cal);
  const pages = Array.from({ length: 7 }, () => { const p = B(0.78, 0.68, 0.01, 0xf4f1e8); scene.add(p); return p; });
  const guy = person(scene, ABIM, [0, 0.62, -1.65]); guy.root.rotation.x = -Math.PI / 2; guy.root.position.set(0, 0.62, -0.1);
  light(scene, 0xffcf8a, 6, [1, 1.5, 0]);
  return t => {
    const day = Math.min(7, Math.floor(t / 0.38));
    win.material = M(day % 2 ? 0xf2c66a : 0x1a2450, day % 2 ? 0.8 : 0.3);
    pages.forEach((p, i) => { const k = clamp((t - (i + 1) * 0.38) / 0.5); p.visible = k < 1; p.position.set(-1.6 + k * 0.5, 2.0 - k * 1.6, -2.03 + k * 0.6); p.rotation.set(k * 2, 0, k * 3); });
    pose(guy, { lSh: [0, 0, 1.7], rSh: [0, 0, -2.6], lEl: [-0.6, 0, 0], head: [0.25, 0.3 * Math.sin(t * 2), 0] });
    guy.setMouth(0.15 + 0.1 * Math.sin(t * 9));
    const hit = punch(t, 0, 0.4) + punch(t, 0.6, 0.3);
    c.fov = 40 - hit * 6; c.updateProjectionMatrix();
    look(c, [1.0, 3.0, 2.2 - t * 0.2], [0, 0.6, -0.9], t);
    return { bloom: 0.4 };
  };
});

const CheckIn = shot(2.8, 4.7, (scene, c) => {
  sky(scene, 'warm', 0.9);
  scene.add(floor(0xd8d4cc), B(8, 4, 0.2, 0x3a2a22, [0, 2, -2.4]), B(3.2, 1.1, 0.8, 0x5a3420, [0, 0.55, -0.6]), B(3.3, 0.06, 0.9, 0xe8e4da, [0, 1.12, -0.6]), B(3.2, 0.12, 0.04, 0xe8bf45, [0, 0.8, -0.18], [0, 0, 0], 0.4));
  for (let i = 0; i < 12; i++) scene.add(B(0.12, 0.16, 0.04, 0xe8bf45, [-1.3 + (i % 6) * 0.5, 2.0 + Math.floor(i / 6) * 0.4, -2.28], [0, 0, 0], 0.3));
  const bell = G(Cyl(0.02, 0.1, 0.08, 0xe8bf45, [0, 0.04, 0]), Ball(0.02, 0xe8bf45, [0, 0.1, 0])); bell.position.set(-0.3, 1.15, -0.35); scene.add(bell);
  bell.children.forEach(m => { m.material = new THREE.MeshPhysicalMaterial({ color: 0xe8bf45, metalness: 1, roughness: 0.2 }); });
  const desk = person(scene, CREW, [0, 0, -1.3]);
  const key = B(0.1, 0.16, 0.02, 0xe8bf45, [0.3, 1.25, -1.0], [0, 0, 0], 0.5); scene.add(key);
  const guy = person(scene, ABIM_J, [-0.4, 0, 0.35], Math.PI);
  const sp = sparks(40, { speed: 0.8, spread: 1.4, gravity: -1, life: 0.5, size: 0.03, dir: V(0, 1, 0), color: [1, 0.85, 0.4] }); sp.position.set(-0.3, 1.25, -0.35); scene.add(sp);
  return t => {
    const slap = punch(t, 2.8, 0.35), k = easeInOut(range(t, 3.3, 3.6));
    pose(guy, { rSh: [-1.3 + slap * 0.5, 0, 0.3], rEl: [-0.4, 0, 0], head: [0.2, 0, 0] });
    pose(desk, { rSh: [-1.3 * k, 0, -0.1], head: [0.1, 0, 0] }); desk.setMouth(0.2 * k);
    key.position.set(0.25, 1.25 + k * 0.05, -1.0 + k * 0.6);
    sp.update(t - 2.8);
    look(c, [1.4, 1.8, 3.0 - slap * 0.4], [-0.3, 1.3, -0.3], t);
    return { bloom: 0.5 };
  };
});

function tub(scene) {
  sky(scene, 'night', 0.7);
  scene.add(floor(0x2a3438), B(3.0, 0.6, 2.2, 0xe8e4da, [0, 0.3, -0.5]));
  const water = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 1.8), new THREE.MeshPhysicalMaterial({ color: 0x3ab8d8, emissive: 0x1a6a8a, emissiveIntensity: 0.8, roughness: 0.05, transmission: 0.3, transparent: true, opacity: 0.85 }));
  water.position.set(0, 0.56, -0.5); scene.add(water);
  light(scene, 0x6ae8ff, 8, [0, 1.0, 0.6], 5);
  const r = rng(14); const bub = Array.from({ length: 16 }, () => { const b = Ball(0.03, 0xe8faff, [0, 0, 0], 0.5); b.userData = [r(), r(), r()]; scene.add(b); return b; });
  return t => bub.forEach(b => { const [a, x, z] = b.userData; b.position.set((x - 0.5) * 2.4, 0.58 + ((t * 0.8 + a) % 1) * 0.25, -1.3 + z * 1.6); });
}

const Soak = shot(4.7, 5.78, (scene, c) => {
  const u = tub(scene);
  const guy = person(scene, ABIM, [0, -0.45, -0.95]);
  return t => {
    u(t); pose(guy, SIT, { lSh: [0, 0, 1.35], rSh: [0, 0, -1.35], lEl: [0, 0, 0], rEl: [0, 0, 0], head: [-0.15, 0.2 * Math.sin(t * 2), 0] }); rap(guy, t);
    look(c, [0.5, 1.7, 1.6 - (t - 4.7) * 0.3], [0, 0.95, -0.8], t);
  };
});

const Tombok = shot(5.78, 7.75, (scene, c) => {
  const u = tub(scene);
  const guy = person(scene, ABIM, [0, -0.45, -0.95]);
  const helper = person(scene, DULLA, [1.9, 0, 0.6], -1.3);
  const stacks = Array.from({ length: 8 }, (_, i) => { const s = B(0.32, 0.1, 0.16, 0x4a8a4a, [1.15 - (i % 2) * 0.38, 0.66 + Math.floor(i / 2) * 0.11, 0.45], [0, 0, 0], 0.15); scene.add(s); return s; });
  const r = rng(8); const bills = Array.from({ length: 18 }, () => { const b = B(0.2, 0.005, 0.09, 0x6aa86a, [0, 0, 0], [0, 0, 0], 0.2); b.userData = [r(), r(), r()]; scene.add(b); return b; });
  return t => {
    u(t);
    const n = [6.13, 6.81, 7.3].filter(a => a <= t).length, add = hits(t, [6.13, 6.81, 7.3], 0.35);
    stacks.forEach((s, i) => { s.visible = i < 2 + n * 2; });
    const rain = Math.max(0, t - 6.81);
    bills.forEach((b, i) => { const [a, x, z] = b.userData; b.visible = rain > 0; b.position.set((x - 0.5) * 3, 3 - ((rain * 1.4 + a * 3) % 3), -0.5 + (z - 0.5) * 2); b.rotation.set(t * 3 + i, i, t * 2); });
    pose(guy, SIT, { lSh: [0, 0, 1.35], lEl: [0, 0, 0], rSh: [-1.8 - add * 0.5, 0, -0.3], rEl: [-0.3, 0, 0], head: [-0.1, -0.3, 0] }); rap(guy, t);
    pose(helper, { chest: [0.3, 0, 0], lSh: [-1.3 - add * 0.3, 0, 0.1], rSh: [-1.3 - add * 0.3, 0, -0.1], lEl: [-0.4, 0, 0], rEl: [-0.4, 0, 0] });
    look(c, [2.6, 2.0, 2.6 - add * 0.2], [0.5, 0.9, -0.3], t);
    return { bloom: 0.5 };
  };
});

const NewKid = shot(7.75, 8.97, (scene, c) => {
  const u = club(scene);
  const kid = person(scene, KID, [-0.3, 0, -1.4]);
  const abim = person(scene, ABIM, [0.9, 0, 0.6], -0.6);
  const a = person(scene, CREW, [-1.7, 0, -1.2], 0.4), b = person(scene, CREW2, [1.8, 0, -1.6], -0.4);
  return t => {
    u(t);
    const z = lerp(-1.4, 0.6, range(t, 7.75, 8.9));
    kid.root.position.z = z; pose(kid, walk(t, 0.35), { lSh: [-0.3, 0, 0.1], rSh: [-0.3, 0, -0.1], lEl: [-1.3, 0, 0], rEl: [-1.3, 0, 0], head: [0.1, Math.sin(t * 5) * 0.6, 0] });
    kid.setMouth(0.1);
    const arm = easeInOut(range(t, 8.5, 8.85));
    pose(abim, { lSh: [-0.4 - arm * 0.5, 0, 0.6 + arm * 0.6], lEl: [-0.4, 0, 0] }); rap(abim, t);
    pose(a, dance(t, 1)); pose(b, dance(t, 3));
    look(c, [0.3, 1.6, 4.4], [0, 1.3, -0.2], t);
  };
});

const Pilot = shot(8.97, 9.9, (scene, c) => {
  sky(scene, 'day');
  const plane = new THREE.Group(); scene.add(plane);
  plane.add(B(3.0, 0.55, 0.65, 0xc8232c), B(0.55, 0.05, 4.2, 0xf2f2ee, [0.3, 0.05, 0]), B(0.35, 0.05, 1.2, 0xf2f2ee, [-1.4, 0.2, 0]), B(0.35, 0.55, 0.05, 0xc8232c, [-1.4, 0.45, 0]));
  const prop = B(0.05, 1.0, 0.12, 0x1a1a1c, [1.55, 0, 0]); plane.add(prop, Ball(0.1, 0xe8bf45, [1.54, 0, 0], 0.3));
  const pilot = makeHuman('street', { ...ABIM_J, cap: 0x5a3a22 }); pilot.root.scale.setScalar(0.62); pilot.root.position.set(0.5, -0.32, 0); pilot.root.rotation.y = Math.PI / 2; plane.add(pilot.root);
  const kid = makeHuman('street', KID); kid.root.scale.setScalar(0.62); kid.root.position.set(-0.45, -0.32, 0); kid.root.rotation.y = Math.PI / 2; plane.add(kid.root);
  const r = rng(51); const clouds = Array.from({ length: 10 }, () => { const cl = Ball(0.7, 0xf4f6f8, [0, 0, 0], 0.15, [1.8, 0.6, 1]); cl.userData = [r(), r(), r()]; scene.add(cl); return cl; });
  return t => {
    plane.position.set(0, 1.2 + Math.sin(t * 4) * 0.1, 0); plane.rotation.x = Math.sin((t - 8.97) * 3) * 0.3;
    prop.rotation.x = t * 40;
    clouds.forEach(cl => { const [a, y, z] = cl.userData; cl.position.set(((a * 30 - t * 9) % 30 + 30) % 30 - 15, -1.5 + y * 4, -6 + z * 4); });
    pose(pilot, SIT, { lSh: [-1.2, 0, 0], rSh: [-1.2, 0, 0], lEl: [-0.4, 0, 0], rEl: [-0.4, 0, 0] }); rap(pilot, t);
    pose(kid, SIT, UP, { head: [0, Math.sin(t * 6) * 0.4, 0] }); kid.setMouth(0.7);
    look(c, [2.8, 2.4, 3.6], [0, 1.25, 0], t, 1.5);
  };
});

const Sag = shot(9.9, 10.76, (scene, c) => {
  sky(scene, 'studio');
  const kid = person(scene, { ...KID, boxers: true }, [-0.3, 0, 0.3]);
  const abim = person(scene, ABIM, [0.6, 0, 0.1], -0.8);
  return t => {
    const yank = punch(t, 10.57, 0.4), down = t >= 10.57;
    kid.armor.boxers.visible = down;
    pose(kid, down ? { head: [0.4, 0, 0], lSh: [-0.6, 0, 0.5], rSh: [-0.6, 0, -0.5], lEl: [-0.6, 0, 0], rEl: [-0.6, 0, 0], drop: -0.04 } : {}); kid.setMouth(down ? 0.8 : 0);
    pose(abim, { chest: [0.2 + yank * 0.25, 0, 0], lSh: [-0.9 + yank * 0.6, 0, 0.1], rSh: [-0.8 + yank * 0.6, 0, -0.1] }); rap(abim, t);
    look(c, [0.2, 1.2, 3.3 - yank * 0.4], [0, 1.15, 0], t);
  };
});

const SagWalk = shot(10.76, 11.6, (scene, c) => {
  const u = club(scene);
  const kid = person(scene, { ...KID, boxers: true }, [0, 0, -1]);
  const abim = person(scene, ABIM, [1.2, 0, -1.8]), cr = person(scene, CREW2, [-1.2, 0, -1.9]);
  return t => {
    u(t);
    const stomp = hits(t, [10.76, 11.14], 0.3), z = lerp(-1, 0.8, range(t, 10.76, 11.6));
    kid.root.position.z = z; pose(kid, waddle(t)); kid.setMouth(0.3);
    abim.root.position.z = z - 0.8; pose(abim, walk(t, 0.35)); rap(abim, t);
    cr.root.position.z = z - 0.9; pose(cr, walk(t + 1, 0.35));
    c.fov = 40 - stomp * 5; c.updateProjectionMatrix();
    look(c, [0, 0.55, z + 3.2], [0, 1.0, z], t, 1 + stomp * 3);
  };
});

const Teach = shot(11.6, 12.77, (scene, c) => {
  sky(scene, 'white');
  scene.add(floor(0x8a8478), B(8, 4, 0.2, 0xe6dcc0, [0, 2, -2.4]), B(3.2, 1.5, 0.08, 0x2f4a3a, [0.3, 1.9, -2.25]));
  const lines = Array.from({ length: 8 }, (_, i) => { const l = B(0.3 + (i % 3) * 0.2, 0.05, 0.02, 0xffd76a, [-0.7 + (i % 3) * 0.7, 2.3 - Math.floor(i / 3) * 0.3, -2.18], [0, 0, i % 2 ? 0.2 : -0.15], 0.6); scene.add(l); return l; });
  scene.add(B(1.0, 0.06, 0.6, 0x8a5a32, [1.4, 0.72, 0.1]));
  const abim = person(scene, ABIM_J, [-0.7, 0, -1.4], 0.5);
  const kid = person(scene, KID, [1.4, 0, 0.6], Math.PI + 0.3);
  return t => {
    const n = Math.floor((t - 11.6) * 6); lines.forEach((l, i) => { l.visible = i < n; });
    pose(abim, { rSh: [-2.2, 0, -0.3], rEl: [-0.2, 0, 0], head: [0, 0.5, 0] }); rap(abim, t);
    pose(kid, SIT, { lSh: [-1.0, 0, 0.1], rSh: [-1.0, 0, -0.1], lEl: [-0.9, 0, 0], rEl: [-0.9, 0, 0], head: [-0.15, 0, 0] });
    look(c, [-0.6, 1.8, 4.6], [-0.3, 1.3, -0.8], t);
  };
});

const Swag = shot(12.77, 13.35, (scene, c) => {
  sky(scene, 'studio');
  const abim = person(scene, ABIM, [0, 0, 0.2]);
  const g = glowSprite(0xffffff, 0.2); g.position.set(0.05, 1.4, 0.35); scene.add(g);
  return t => {
    const k = easeOut(range(t, 12.77, 12.95)), flash = punch(t, 12.77, 0.4);
    pose(abim, { chest: [-0.1 * k, -0.3 * k, 0], head: [-0.15 * k, 0.4 * k, 0], rSh: [0, 0, -2.6 * k], rEl: [0, 0, 0], lSh: [-0.3, 0, 0.5 * k], lEl: [-1.9 * k, 0, 0] });
    abim.setMouth(0.5 * k);
    g.material.opacity = 0.4 + 0.6 * Math.abs(Math.sin(t * 9)); g.scale.setScalar(0.12 + 0.15 * flash);
    look(c, [0, 1.45, 2.6 - flash * 0.6], [0, 1.35, 0], t);
    return { bloom: 0.5 + flash * 1.5, exposure: 1 + flash * 0.6 };
  };
});

const FLASHES = [13.36, 13.64, 14.0];
const Shoot = shot(13.35, 14.3, (scene, c) => {
  sky(scene, 'studio');
  scene.add(B(3.6, 3.6, 0.05, 0xf2f2ee, [0, 1.8, -0.8]));
  const abim = person(scene, ABIM, [0.2, 0, 0.1]);
  const ph = person(scene, CREW, [-1.4, 0, 2.0], Math.PI * 0.85);
  const camBox = B(0.3, 0.22, 0.2, 0x1a1a1c, [0, 0, 0]); scene.add(camBox);
  const fl = light(scene, 0xffffff, 0, [-1.3, 1.6, 1.6], 8);
  return t => {
    const flash = hits(t, FLASHES, 0.2), n = FLASHES.filter(x => x <= t).length;
    pose(abim, n % 2 ? { chest: [0, -0.4, 0], lSh: [-0.3, 0, 0.6], lEl: [-1.8, 0, 0], rSh: [0, 0, -2.6], rEl: [0, 0, 0], head: [0, 0.3, 0] } : { chest: [0, 0.3, 0], lSh: [0, 0, 2.6], lEl: [0, 0, 0], rSh: [-0.3, 0, -0.6], rEl: [-1.8, 0, 0], head: [0, -0.2, 0] });
    abim.setMouth(0.4);
    pose(ph, { chest: [0.15, 0, 0], lSh: [-1.4, 0, 0.2], rSh: [-1.4, 0, -0.2], lEl: [-0.6, 0, 0], rEl: [-0.6, 0, 0] });
    camBox.position.set(-1.25, 1.55, 1.5); fl.intensity = flash * 40;
    look(c, [-2.0, 1.5, 4.2], [0.2, 1.3, 0], t);
    return { bloom: 0.4 + flash, exposure: 1 + flash * 0.5 };
  };
});

const Twin = shot(14.3, 15.0, (scene, c) => {
  sky(scene, 'studio');
  const a = person(scene, ABIM, [-0.6, 0, 0.2], 0.3), b = person(scene, KID_SWAG, [0.6, 0, 0.2], -0.3);
  return t => {
    const bob = Math.abs(Math.sin(t * 7.5)) * -0.04;
    pose(a, { drop: bob, chest: [-0.08, 0, 0], lSh: [-0.3, 0, 0.6], lEl: [-1.8, 0, 0], rSh: [0, 0, -2.7], rEl: [0, 0, 0], head: [-0.1, 0.2, 0] });
    pose(b, { drop: bob, chest: [-0.08, 0, 0], rSh: [-0.3, 0, -0.6], rEl: [-1.8, 0, 0], lSh: [0, 0, 2.7], lEl: [0, 0, 0], head: [-0.1, -0.2, 0] });
    a.setMouth(0.5); b.setMouth(0.5);
    look(c, [0, 1.5, 4.8 - range(t, 14.3, 14.5) * 0.4], [0, 1.4, 0], t);
    return { bloom: 0.5 };
  };
});

const SagRow = shot(15.0, 15.86, (scene, c) => {
  const u = club(scene);
  const kids = [-2, -1, 0, 1, 2].map(x => person(scene, { ...(x === 0 ? KID_SWAG : KID), boxers: true }, [x * 0.85, 0, 0]));
  return t => {
    u(t);
    const z = lerp(-1.4, 0.3, range(t, 15.0, 15.9));
    kids.forEach((k, i) => { k.root.position.z = z - Math.abs(i - 2) * 0.3; pose(k, waddle(t)); k.setMouth(0.3); });
    look(c, [0, 1.3, 4.6], [0, 1.0, 0], t);
  };
});

const SagLow = shot(15.86, 16.7, (scene, c) => {
  const u = club(scene);
  const ks = [[0, 0.3, KID_SWAG], [-1.2, -0.6, KID], [1.2, -0.6, KID]].map(([x, z, o]) => person(scene, { ...o, boxers: true }, [x, 0, z]));
  return t => {
    u(t);
    const stomp = hits(t, [15.86, 16.23], 0.3);
    ks.forEach((k, i) => { pose(k, waddle(t + i * 0.5), { drop: -0.08 - (i === 0 ? stomp * 0.06 : 0) }); });
    look(c, [1.1 - (t - 15.86) * 1.4, 0.35 + stomp * 0.05, 2.0], [0, 0.8, 0], t, 1 + stomp * 4);
  };
});

function runway(scene) {
  sky(scene, 'night', 0.6);
  scene.add(B(1.8, 0.3, 14, 0xe8e4da, [0, 0.15, -3]), B(0.04, 0.05, 14, 0xffd76a, [-0.92, 0.31, -3], [0, 0, 0], 1), B(0.04, 0.05, 14, 0xffd76a, [0.92, 0.31, -3], [0, 0, 0], 1));
  const r = rng(66); const fl = Array.from({ length: 14 }, (_, i) => { const g = glowSprite(0xffffff, 0.3); g.position.set((i % 2 ? 1 : -1) * (1.7 + r() * 0.6), 1.5 + r() * 0.6, 1.5 - Math.floor(i / 2) * 1.2); g.userData = r() * 20; scene.add(g); return g; });
  light(scene, 0xffffff, 14, [0, 4, 2], 12);
  return t => fl.forEach(g => { const on = Math.sin(t * 27 + g.userData) > 0.85; g.material.opacity = on ? 1 : 0.1; g.scale.setScalar(on ? 0.45 : 0.1); });
}
const Catwalk = shot(16.7, 17.63, (scene, c) => {
  const u = runway(scene);
  const kid = person(scene, KID_SWAG, [0, 0.3, -2.4]);
  const crowd = [[-2.0, -0.5, CREW, 1.2], [2.0, -1.7, DULLA, -1.2], [-2.2, -2.9, CREW2, 1.2]].map(([x, z, o, ry]) => person(scene, o, [x, 0, z], ry));
  return t => {
    u(t);
    const z = lerp(-2.4, 0.4, range(t, 16.7, 17.63));
    kid.root.position.z = z; pose(kid, walk(t, 0.4), { lSh: [-0.2, 0, 0.5], lEl: [-1.6, 0, 0] }); kid.setMouth(0.2);
    crowd.forEach((p, i) => { pose(p, { head: [0, (p.root.position.x > 0 ? -1 : 1) * 0.4, 0] }); p.setMouth(0.6); });
    look(c, [0, 1.8, 4.2], [0, 1.6, z * 0.4], t);
  };
});

const Pamer = shot(17.63, 18.2, (scene, c) => {
  const u = runway(scene);
  const kid = person(scene, { ...KID_SWAG }, [0, 0.3, 0.2]);
  const crowd = [[-0.9, 1.7, CREW], [0.9, 1.8, DULLA], [-1.8, 1.3, CREW2], [1.8, 1.3, CREW]].map(([x, z, o]) => {
    const h = person(scene, o, [x, 0, z], Math.PI);
    const p = G(B(0.08, 0.15, 0.015, 0x1a1a1c), B(0.065, 0.12, 0.005, 0xbfe8ff, [0, 0, -0.01], [0, 0, 0], 1)); scene.add(p); h.phone = p; return h;
  });
  return t => {
    u(t);
    const k = easeOut(range(t, 17.63, 17.85));
    pose(kid, { lSh: [-1.4 * k, 0, 0.2], lEl: [-1.6 * k, 0, 0], rSh: [-0.3, 0, -0.6], rEl: [-1.4, 0, 0], head: [-0.2, 0, 0], chest: [0, Math.sin(t * 3) * 0.2, 0] }); kid.setMouth(0.6);
    crowd.forEach((h, i) => { pose(h, { rSh: [-2.6, 0, -0.1], rEl: [-0.2, 0, 0] }); h.root.updateMatrixWorld(true); const w = h.j.rWr.getWorldPosition(V(0, 0, 0)); h.phone.position.set(w.x, w.y + 0.02, w.z - 0.08); });
    look(c, [0, 2.4, 4.2], [0, 1.5, 0.2], t);
  };
});

function gallery(scene) {
  sky(scene, 'white');
  scene.add(floor(0xd8d4cc), B(10, 5, 0.2, 0xf4f2ec, [0, 2.5, -2.6]));
  for (const [x, col] of [[-2.4, 0xc8232c], [2.4, 0x2a5ac8]]) scene.add(B(1.2, 1.5, 0.06, 0x1a1a1c, [x, 2.0, -2.45]), B(1.0, 1.3, 0.04, col, [x, 2.0, -2.41]), Ball(0.28, 0xf2f2ee, [x, 2.0, -2.38], 0, [1, 1, 0.2]));
}
const Hang = shot(18.2, 19.34, (scene, c) => {
  gallery(scene);
  const abim = person(scene, ABIM_J, [0, 0, 1], Math.PI);
  const fr = G(B(1.3, 1.0, 0.06, 0xe8bf45, [0, 0, 0], [0, 0, 0], 0.2), B(1.1, 0.8, 0.04, 0x7a2aff, [0, 0, -0.02])); scene.add(fr);
  return t => {
    const up = easeInOut(range(t, 18.5, 19.2)), z = lerp(1.2, -1.5, range(t, 18.2, 18.9));
    abim.root.position.z = z; pose(abim, t < 18.9 ? walk(t, 0.35) : {}, { lSh: [-2.1 - up * 0.5, 0, 0.3], rSh: [-2.1 - up * 0.5, 0, -0.3], lEl: [-0.2, 0, 0], rEl: [-0.2, 0, 0] });
    fr.position.set(0, 1.85 + up * 0.5, z - 0.55);
    look(c, [1.4, 1.7, 4.2], [0, 1.7, -1.0], t);
  };
});

const Pedestal = shot(19.34, 20.1, (scene, c) => {
  gallery(scene);
  scene.add(B(1.0, 0.8, 1.0, 0xf8f8f4, [0, 0.4, -1.0]));
  const kid = person(scene, { ...KID_SWAG, boxers: true }, [0, 0.8, -1.0], 0.2);
  const a = person(scene, CREW, [-1.5, 0, 0.6], Math.PI - 0.5), b = person(scene, CREW2, [1.4, 0, 0.8], Math.PI + 0.5), ab = person(scene, ABIM, [-1.3, 0, -1.3], 0.8);
  const spot = light(scene, 0xfff6e0, 0, [0, 3.4, -0.4], 4);
  return t => {
    const k = easeOut(range(t, 19.34, 19.6)); spot.intensity = 12 * k;
    pose(kid, { chest: [-0.05, 0, 0], lSh: [-0.3, 0, 0.6], lEl: [-1.8, 0, 0], rSh: [0, 0, -2.7], rEl: [0, 0, 0], head: [-0.15, 0, 0] });
    pose(a, { head: [-0.3, 0, 0], lSh: [0.3, 0, 0.1], rSh: [0.3, 0, -0.1] }); pose(b, { head: [-0.3, 0, 0], rSh: [-0.9, 0, -0.1], rEl: [-1.6, 0, 0] }); b.setMouth(0.6);
    pose(ab, { rSh: [-1.5, 0, -0.4], rEl: [0, 0, 0] }); rap(ab, t);
    look(c, [-1.0, 1.9, 4.2 - k * 0.5], [0, 1.6, -0.6], t);
  };
});

function bar(scene) {
  sky(scene, 'club', 0.45);
  scene.add(floor(0x3a2418), B(10, 5, 0.2, 0x7a4a2a, [0, 2.5, -2.4]), Torus(0.6, 0.04, 0xff2a2a, [0, 2.8, -2.25], [0, 0, 0], 1.2));
  light(scene, 0xff3a3a, 6, [0, 2.8, -1.6], 5); light(scene, 0xffd8a0, 10, [1, 3, 2], 10);
}
const Hater = shot(20.1, 20.82, (scene, c) => {
  bar(scene);
  const d = person(scene, DULLA, [0.8, 0, -0.1], -1.2), a = person(scene, ABIM_J, [-0.5, 0, 0], 1.2);
  const bs = [0, 1, 2, 3].map(() => { const b = bubble(); scene.add(b); return b; });
  return t => {
    const yap = Math.abs(Math.sin(t * 21));
    pose(d, { chest: [0.15 + yap * 0.1, 0, 0], head: [-yap * 0.3, 0, 0], rSh: [-1.6, 0, -0.2 + yap * 0.3], lSh: [-0.6, 0, 0.6], lEl: [-1.2, 0, 0] }); d.setMouth(yap);
    pose(a, {}); a.setMouth(0);
    bs.forEach((b, i) => { const k = clamp((t - 20.15 - i * 0.12) / 0.45); b.visible = k > 0; b.position.set(lerp(0.6, -0.3, k) + i * 0.1, lerp(2.0, 2.4, k) + i * 0.12, 0.1); b.rotation.y = 1.2; });
    look(c, [-1.6, 1.7, 3.0], [0.3, 1.6, -0.1], t);
  };
});

const Glare = shot(20.82, 21.6, (scene, c) => {
  bar(scene);
  const a = person(scene, ABIM_J);
  const eyes = [-1, 1].map(s => { const e = glowSprite(0xff2a1a, 0.05); scene.add(e); e.s = s; return e; });
  const red = light(scene, 0xff2a1a, 0, [0, 1.8, 0.8], 3);
  return t => {
    const k = easeOut(range(t, 20.82, 21.12));
    pose(a, { head: [0.12, 0, 0] }); a.setMouth(0); a.root.updateMatrixWorld(true);
    eyes.forEach(e => { const p = a.j.head.localToWorld(V(e.s * 0.035, 0.11, 0.1)); e.position.copy(p); e.scale.setScalar(0.03 + k * 0.08); e.material.opacity = k; });
    red.intensity = k * 8;
    c.fov = 30 - k * 10; c.updateProjectionMatrix();
    look(c, [0, 1.72, 1.6 - k * 0.4], [0, 1.7, 0], t, 0.3 + k * 2);
    return { bloom: 0.6 + k, dof: { focus: 1.4, aperture: 0.01, maxblur: 0.01 } };
  };
});

const Yell = shot(21.6, 22.34, (scene, c) => {
  bar(scene);
  const kid = person(scene, KID_SWAG, [0, 0, 0.1]);
  const crew = [[-1.3, 0.2, CREW], [1.3, 0.2, DULLA], [0, -1.2, CREW2]].map(([x, z, o]) => { const h = person(scene, o, [x, 0, z], Math.atan2(-x, 0.1 - z)); h.b = bubble(); scene.add(h.b); return h; });
  return t => {
    pose(kid, { head: [0.3, 0, 0], lSh: [-0.3, 0, 0.3], rSh: [-0.3, 0, -0.3], chest: [0.1, 0, 0] }); kid.setMouth(0);
    crew.forEach((h, i) => {
      const yap = Math.abs(Math.sin(t * 21 + i));
      pose(h, { chest: [0.2 + yap * 0.15, 0, 0], head: [-yap * 0.3, 0, 0], rSh: [-1.5, 0, -0.2] }); h.setMouth(yap);
      const k = clamp((t - 21.6 - i * 0.15) / 0.45), x = h.root.position.x, z = h.root.position.z;
      h.b.visible = k > 0; h.b.position.set(lerp(x, x * 0.3, k), 2.0, lerp(z, z * 0.3 + 0.1, k)); h.b.lookAt(c.position);
    });
    look(c, [0, 2.4, 3.6], [0, 1.4, -0.1], t);
  };
});

const Block = shot(22.34, 23.25, (scene, c) => {
  bar(scene);
  const kid = person(scene, KID_SWAG, [0, 0, 0.1]);
  const ab = person(scene, ABIM, [1.0, 0, -0.3], -0.5);
  const hp = G(Cyl(0.05, 0.05, 0.05, 0x1a1a1c, [-0.1, 0, 0], [0, 0, Math.PI / 2]), Cyl(0.05, 0.05, 0.05, 0x1a1a1c, [0.1, 0, 0], [0, 0, Math.PI / 2]), Torus(0.1, 0.012, 0x1a1a1c, [0, 0.03, 0], [0, 0, 0]));
  hp.children[2].geometry = new THREE.TorusGeometry(0.1, 0.012, 8, 20, Math.PI); scene.add(hp);
  const bs = [0, 1, 2, 3, 4].map(() => { const b = bubble(); scene.add(b); return b; });
  return t => {
    const on = easeOut(range(t, 22.34, 22.55));
    pose(kid, dance(t), { lSh: [-1.6 * on, 0, 0.1], lEl: [-0.1, 0, 0] }); kid.setMouth(0.4);
    pose(ab, { lSh: [-1.6 + on * 0.8, 0, 0.6], lEl: [-0.5, 0, 0] }); rap(ab, t);
    kid.root.updateMatrixWorld(true); const hpos = kid.j.head.localToWorld(V(0, 0.1, 0)); hp.position.copy(hpos); hp.quaternion.copy(kid.j.head.getWorldQuaternion(new THREE.Quaternion())); hp.visible = on > 0.5;
    bs.forEach((b, i) => {
      const k = (t - 22.4 - i * 0.12) / 0.4; b.visible = k > 0;
      const back = Math.max(0, k - 1), q = Math.min(1, k) - back * 1.2;
      b.position.set(lerp(-2.2, -0.45, q) - back * 0.3 * (i - 2), 1.8 + back * 0.6 + (i - 2) * 0.1, 0.5); b.rotation.set(0, 0.8, back * 3 + i);
    });
    look(c, [0.3, 1.7, 3.0], [0, 1.5, 0], t);
  };
});

function puppetStage(scene) {
  sky(scene, 'stage', 0.5);
  scene.add(floor(0x2a1e16), B(8, 0.6, 0.4, 0x7a1a20, [0, 4.6, -1]), B(1.2, 5, 0.3, 0x7a1a20, [-3.2, 2.5, -1]), B(1.2, 5, 0.3, 0x7a1a20, [3.2, 2.5, -1]));
  light(scene, 0xfff2d8, 18, [0, 4, 2.5], 10);
  const bar = G(B(2.6, 0.08, 0.08, 0x8a5a32), B(0.08, 0.08, 1.0, 0x8a5a32)); scene.add(bar);
  const strs = [0, 1, 2].map(() => { const top = Cyl(0.004, 0.004, 1, 0xf4f4f0, [0, 0, 0], [0, 0, 0], 0.8), low = Cyl(0.004, 0.004, 1, 0xf4f4f0, [0, 0, 0], [0, 0, 0], 0.8); scene.add(top, low); return [top, low]; });
  const seg = (m, a, b) => { m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(1, Math.max(0.001, a.distanceTo(b)), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); };
  return (t, kid, cut, cutT) => {
    const sway = Math.sin(t * 15) * 0.12 * (cut ? 0 : 1), fall = cut ? Math.min(2.5, (t - cutT) * 5) : 0;
    bar.position.set(sway, 4.2 + fall * 0.4, 0.2);
    kid.root.updateMatrixWorld(true);
    const ends = [kid.j.lWr.localToWorld(V(0, -0.06, 0)), kid.j.rWr.localToWorld(V(0, -0.06, 0)), kid.j.head.localToWorld(V(0, 0.2, 0))];
    strs.forEach(([top, low], i) => {
      const anchor = V(sway + [-1.2, 1.2, 0][i], 4.2 + fall * 0.4, 0.2);
      if (!cut) { seg(top, anchor, ends[i]); low.visible = false; } else {
        const mid = anchor.clone().lerp(ends[i], 0.5); seg(top, anchor, mid.clone().add(V(0, fall * 0.4, 0)));
        low.visible = fall < 2.4; seg(low, mid.clone().add(V(0, -fall * 0.6, 0)), V(mid.x + fall * 0.3, Math.max(0.01, mid.y - fall * 0.6 - 0.8), mid.z));
      }
    });
  };
}
const strung = (t, k = 1) => ({ lSh: [0, 0, 1.25 + Math.sin(t * 15) * 0.25 * k], rSh: [0, 0, -1.25 - Math.cos(t * 15) * 0.25 * k], lEl: [0, 0, 0], rEl: [0, 0, 0], lHip: [-Math.max(0, Math.sin(t * 15)) * 0.6 * k, 0, 0.05], rHip: [-Math.max(0, -Math.sin(t * 15)) * 0.6 * k, 0, -0.05], lKn: [0.4 * k, 0, 0], rKn: [0.4 * k, 0, 0], head: [0.3 * k, 0, 0], drop: 0.15 * k });

const Puppet = shot(23.25, 24.39, (scene, c) => {
  const u = puppetStage(scene);
  const kid = person(scene, KID_SWAG, [0, 0, 0.2]);
  return t => { pose(kid, strung(t)); kid.setMouth(0); u(t, kid, false); look(c, [0, 2.0, 5.2], [0, 1.9, 0], t); };
});

const Snap = shot(24.39, 26.4, (scene, c) => {
  const u = puppetStage(scene);
  const kid = person(scene, KID_SWAG, [0, 0, 0.2]);
  const ab = person(scene, ABIM, [1.4, 0, -0.3], -0.4); ab.root.visible = false;
  const sp = sparks(120, { speed: 2.5, spread: 1.5, gravity: -4, life: 0.8, size: 0.05, dir: V(0, 1, 0), color: [1, 0.85, 0.4] }); sp.position.set(0, 2.4, 0.2); scene.add(sp);
  return t => {
    const cut = t >= 24.95, flash = punch(t, 24.95, 0.4), jump = punch(t, 25.4, 0.6), free = t > 25.8;
    if (free) { pose(kid, dance(t)); kid.root.position.y = 0; } else { pose(kid, cut ? { ...strung(24.95, 0), ...UP } : strung(t)); kid.root.position.y = jump * 0.6; }
    kid.setMouth(cut ? 0.7 : 0);
    ab.root.visible = free; if (free) { pose(ab, dance(t, 2)); rap(ab, t); }
    u(cut ? t : t, kid, cut, 24.95); sp.update(t - 24.95);
    look(c, [0, 1.9 - flash * 0.2, 5.0 - flash], [0, 1.7, 0], t, 0.6 + flash * 4);
    return { bloom: 0.5 + flash * 1.5, exposure: 1 + flash * 0.5 };
  };
});

function rockStage(scene) {
  sky(scene, 'stage', 0.5);
  scene.add(floor(0x1e1010));
  light(scene, 0xff2a1a, 16, [0, 3, 1.5], 10); light(scene, 0xffd8b0, 14, [-1, 2, 4], 9);
}
const GuitarShot = shot(26.4, 27.72, (scene, c) => {
  rockStage(scene); [-2.2, 2.2].forEach(x => { scene.add(amp(x), amp(x, 1.4)); });
  const ab = person(scene, ABIM); const g = guitar(); scene.add(g);
  return t => {
    const up = easeInOut(range(t, 27.1, 27.6)), strum = Math.sin(t * 36) * 0.3 * (1 - up);
    pose(ab, { chest: [Math.abs(Math.sin(t * 7.5)) * 0.15 * (1 - up), 0, 0], head: [-0.3 * up, 0, 0], lSh: [-1.0 - up * 1.7, 0, 0.3], lEl: [-0.9 + up * 0.7, 0, 0], rSh: [-0.6 - up * 2.1 + strum, 0, -0.3], rEl: [-1.2 + up * 1.0, 0, 0] }); rap(ab, t);
    g.position.set(0.05, 1.1 + up * 1.15, 0.25 - up * 0.1); g.rotation.set(0, 0, 0.45 + up * 1.0);
    look(c, [0.6, 1.5, 3.6 - up * 0.5], [0, 1.5, 0], t);
  };
});

const Smash = shot(27.72, 28.9, (scene, c) => {
  rockStage(scene);
  const amps = [-2.2, 2.2].map((x, i) => { const g = G(amp(0), amp(0, 1.4)); g.position.x = x; scene.add(g); return g; });
  const ab = person(scene, ABIM); const g = guitar(); scene.add(g);
  const r = rng(27); const bits = Array.from({ length: 16 }, () => { const b = B(0.07, 0.07, 0.07, r() > 0.5 ? 0xc8232c : 0xffd76a, [0, 0, 0], [0, 0, 0], 0.8); b.userData = [r() * Math.PI * 2, r()]; scene.add(b); return b; });
  const sp = sparks(150, { speed: 3, spread: 1.4, gravity: -5, life: 0.9, size: 0.06, dir: V(0, 1, 0.3), color: [1, 0.6, 0.2] }); sp.position.set(0.1, 0.2, 0.8); scene.add(sp);
  return t => {
    const hit = punch(t, 28.26, 0.5), after = Math.max(0, t - 28.26), swing = easeIn2(range(t, 27.9, 28.26)), tip = easeInOut(range(t, 28.3, 28.7));
    pose(ab, { chest: [swing * 0.5, 0, 0], head: [swing * 0.4, 0, 0], lSh: [-2.7 + swing * 2.6, 0, 0.3], rSh: [-2.7 + swing * 2.6, 0, -0.3], lEl: [0, 0, 0], rEl: [0, 0, 0] }); ab.setMouth(0.4 + hit * 0.5);
    amps.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * tip * 1.2; });
    g.visible = t < 28.26; g.position.set(0, 2.6 - swing * 2.0, 0.2 + swing * 0.6); g.rotation.set(0, 0, Math.PI / 2 + swing * 0.3);
    bits.forEach(b => { const [a, v] = b.userData, k = Math.min(after, 0.8); b.visible = after > 0; b.position.set(Math.cos(a) * k * 2.2, 0.2 + v * 3 * k - k * k * 2, 0.8 + Math.sin(a) * k); b.rotation.set(t * 9, t * 7, 0); });
    sp.update(after > 0 ? after : -1);
    look(c, [-1.4, 1.0, 3.4 - hit * 0.5], [0, 1.1, 0.2], t, 0.6 + hit * 6);
    return { bloom: 0.5 + hit * 1.5, exposure: 1 + hit * 0.6 };
  };
});
function easeIn2(x) { return x * x; }

const Surf = shot(28.9, 30.7, (scene, c) => {
  const u = club(scene);
  const crowd = [[-2.2, 0.4, CREW], [-1.1, 0.6, DULLA], [0, 0.4, CREW2], [1.1, 0.6, CREW], [2.2, 0.4, KID], [-1.6, -0.6, KID], [0.6, -0.5, CREW2], [1.8, -0.6, DULLA]].map(([x, z, o]) => person(scene, o, [x, 0, z]));
  const ab = person(scene, ABIM); ab.root.rotation.set(0, 0, Math.PI / 2);
  return t => {
    u(t);
    const x = lerp(-2.6, 2.2, range(t, 28.9, 30.7));
    crowd.forEach((h, i) => { pose(h, UP, { head: [-0.4, 0, 0], drop: -Math.abs(Math.sin(t * 7 + i)) * 0.05 }); h.setMouth(0.6); });
    ab.root.position.set(x + 0.95, 2.55 + Math.sin(t * 9) * 0.05, 0.1);
    pose(ab, { lSh: [0, 0, 2.8], rSh: [0, 0, -2.8], lEl: [0, 0, 0], rEl: [0, 0, 0], head: [-0.2, 0, 0] }); rap(ab, t);
    look(c, [x * 0.4, 2.6, 5.4], [x * 0.4, 2.2, 0], t);
  };
});

const PYRO = [30.7, 31.6];
const Pyro = shot(30.7, 32.3, (scene, c) => {
  const u = club(scene);
  const f = flames(scene, [-2.4, -1.2, 1.2, 2.4], -0.8);
  const fl = light(scene, 0xffb040, 10, [0, 2, 2.5], 10);
  const ab = person(scene, ABIM, [0, 0, 0.9]), d = person(scene, DULLA, [-1.6, 0, 0.3], 0.3), cr = person(scene, CREW, [1.6, 0, 0.3], -0.3);
  const sp = [-2.4, -1.2, 1.2, 2.4].map(x => { const s = sparks(60, { speed: 2.5, spread: 0.5, gravity: -3, life: 1, size: 0.05, dir: V(0, 1, 0), color: [1, 0.6, 0.2] }); s.position.set(x, 1, -0.8); scene.add(s); return s; });
  return t => {
    u(t);
    const burst = hits(t, PYRO, 0.6); f(t, burst); fl.intensity = 10 + burst * 40;
    const last = PYRO.filter(p => p <= t).pop() ?? 30.7; sp.forEach(s => s.update(t - last));
    pose(ab, UP, { head: [-0.3, 0, 0], drop: burst * 0.1 }); ab.setMouth(0.8); ab.root.position.y = burst * 0.25;
    pose(d, dance(t, 1)); pose(cr, dance(t, 2.5));
    c.fov = 34 - burst * 5; c.updateProjectionMatrix();
    look(c, [Math.sin((t - 30.7) * 0.8) * 1.6, 1.4, 5.0 - burst * 0.5], [0, 1.7, 0], t, 0.6 + burst * 3);
    return { bloom: 0.8 + burst, exposure: 1 + burst * 0.3 };
  };
});

function pool(scene) {
  sky(scene, 'night', 0.6);
  scene.add(floor(0xc8c4bc));
  const w = new THREE.Mesh(new THREE.BoxGeometry(5, 0.05, 4), new THREE.MeshPhysicalMaterial({ color: 0x2a8ad8, emissive: 0x1a5aa8, emissiveIntensity: 0.8, roughness: 0.05 })); w.position.set(0, 0.02, -0.8); scene.add(w);
  [-3.6, 3.6].forEach(x => scene.add(Cyl(0.05, 0.05, 3.4, 0x3a3a3e, [x, 1.7, -2.6]), Ball(0.18, 0xfff2c8, [x, 3.4, -2.6], 1.5)));
  light(scene, 0x4ab8ff, 10, [0, 1, 0], 6); light(scene, 0xdfe8ff, 10, [0, 4, 3], 12);
}
const Splash = shot(32.3, 33.4, (scene, c) => {
  pool(scene);
  const ab = person(scene, ABIM, [0, 0, 1.2]);
  const r = rng(39); const drops = Array.from({ length: 20 }, () => { const d = Ball(0.08, 0xe8faff, [0, 0, 0], 0.6); d.userData = [r() * Math.PI * 2, r()]; scene.add(d); return d; });
  return t => {
    const fall = easeIn2(range(t, 32.3, 32.75)), hit = t >= 32.75 ? Math.min(1, (t - 32.75) / 0.6) : 0;
    ab.root.rotation.x = -fall * Math.PI / 2; ab.root.position.set(0, 0.05 - fall * 0.05, 1.2 - fall * 1.2);
    pose(ab, UP, { head: [-0.3 - fall * 0.3, 0, 0] }); ab.setMouth(0.8);
    drops.forEach(d => { const [a, v] = d.userData; d.visible = hit > 0 && hit < 1; d.position.set(Math.cos(a) * hit * 1.4, Math.sin(hit * Math.PI) * (1 + v * 1.4), -0.6 + Math.sin(a) * hit); });
    look(c, [3.2, 2.2, 3.0], [0, 0.9, 0.2], t, 0.6 + punch(t, 32.75, 0.4) * 5);
  };
});

const Laugh = shot(33.4, 34.5, (scene, c) => {
  pool(scene);
  scene.add(Torus(0.6, 0.18, 0xff5a8a, [0, 0.12, -0.6], [Math.PI / 2, 0, 0], 0.2));
  const ab = person(scene, ABIM, [0, 0.25, -0.1]); ab.root.rotation.x = -Math.PI / 2 + 0.3;
  const fr = [[-1.8, 1.6, CREW], [1.8, 1.7, DULLA]].map(([x, z, o]) => person(scene, o, [x, 0, z], Math.PI + x * 0.2));
  return t => {
    const ha = Math.abs(Math.sin(t * 27));
    ab.root.position.y = 0.25 + Math.sin(t * 6) * 0.04; ab.root.rotation.z = Math.sin(t * 3) * 0.2;
    pose(ab, { lSh: [0, 0, 1.3], rSh: [0, 0, -1.3], lEl: [-0.4, 0, 0], rEl: [-0.4, 0, 0], head: [-0.2 + ha * 0.15, 0, 0], lHip: [-0.3, 0, 0.1], lKn: [0.2, 0, 0] }); ab.setMouth(0.4 + ha * 0.5);
    fr.forEach((h, i) => { const k = Math.abs(Math.sin(t * 27 + i)); pose(h, { chest: [0.2 + k * 0.2, 0, 0], lSh: [-0.9, 0, 0.3], rSh: [-0.9, 0, -0.3], lEl: [-1.4, 0, 0], rEl: [-1.4, 0, 0], head: [-0.3, 0, 0] }); h.setMouth(0.5 + k * 0.4); });
    look(c, [0.3, 2.8, 2.6], [0, 0.4, -0.4], t);
  };
});

function neon(scene) {
  sky(scene, 'neon', 0.5);
  scene.add(floor(0x0e0820));
  const lines = Array.from({ length: 12 }, () => { const l = B(14, 0.02, 0.05, 0xff3ad8, [0, 0.01, 0], [0, 0, 0], 2); scene.add(l); return l; });
  [-6, -3, 0, 3, 6].forEach(x => scene.add(B(0.05, 0.02, 40, 0x3ae8ff, [x, 0.01, -10], [0, 0, 0], 2)));
  const r = rng(92); const towers = Array.from({ length: 10 }, (_, i) => { const h = 2 + r() * 6; const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, h, 1.2), new THREE.MeshPhysicalMaterial({ color: 0xc8ccd4, metalness: 1, roughness: 0.15 })); m.position.set((i % 2 ? 1 : -1) * (3.6 + r() * 2), h / 2, 0); m.userData = i * 3; scene.add(m); return m; });
  light(scene, 0xff8ae8, 12, [0, 4, 3], 12);
  return t => { const sp = (t - 34.5) * 8; lines.forEach((l, i) => { l.position.z = 4 - ((i * 2 + sp) % 24); }); towers.forEach(m => { m.position.z = 3 - ((m.userData + sp) % 30); }); };
}
const Future = shot(34.5, 36.06, (scene, c) => {
  const u = neon(scene);
  const board = G(B(0.9, 0.06, 1.8, 0xe8eef4, [0, 0, 0], [0, 0, 0], 0.3), B(0.7, 0.03, 0.3, 0x3ae8ff, [0, -0.05, 0.6], [0, 0, 0], 2), B(0.7, 0.03, 0.3, 0x3ae8ff, [0, -0.05, -0.6], [0, 0, 0], 2)); scene.add(board);
  const ab = person(scene, { ...ABIM, top: 0xc8ccd4 });
  light(scene, 0x3ae8ff, 8, [0, 0.4, 1], 4);
  return t => {
    u(t);
    const y = 0.9 + Math.sin(t * 6) * 0.12;
    board.position.set(0, y, 0.4); board.rotation.z = Math.sin(t * 4.5) * 0.1;
    ab.root.position.set(0, y + 0.03, 0.4); ab.root.rotation.z = board.rotation.z;
    pose(ab, { lHip: [-0.2, 0, 0.2], rHip: [0.2, 0, -0.2], lKn: [0.3, 0, 0], rKn: [0.3, 0, 0], lSh: [-0.3, 0, 1.0], rSh: [-0.3, 0, -1.0], lEl: [-0.4, 0, 0], rEl: [-0.4, 0, 0], chest: [0.1, 0, 0] }); rap(ab, t);
    look(c, [Math.sin(t) * 0.8, 1.9, 4.6], [0, 1.9, 0.4], t);
    return { bloom: 0.9 };
  };
});

const Bling = shot(36.06, 37.06, (scene, c) => {
  sky(scene, 'neon', 0.6);
  scene.add(floor(0x0e0820));
  const ab = person(scene, ABIM);
  light(scene, 0xffffff, 6, [0.5, 1.9, 1.4], 4);
  const r = rng(17); const ice = Array.from({ length: 24 }, () => { const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.035), new THREE.MeshPhysicalMaterial({ color: 0xeaf6ff, metalness: 0.3, roughness: 0.05, emissive: 0x8ab0d8, emissiveIntensity: 0.8 })); d.userData = [r(), r(), r()]; scene.add(d); return d; });
  const glints = [0, 1, 2].map(() => { const g = glowSprite(0xffffff, 0.05); scene.add(g); return g; });
  return t => {
    const open = easeOut(range(t, 36.06, 36.25)), k = easeInOut(range(t, 36.1, 36.6));
    pose(ab, { lSh: [-0.4, 0, 0.7], rSh: [-0.4, 0, -0.7], lEl: [-1.2, 0, 0], rEl: [-1.2, 0, 0], head: [-0.1, 0, 0] });
    ab.setMouth(0.1 + open * 0.32);
    ice.forEach((d, i) => { const [a, x, z] = d.userData; d.position.set((x - 0.5) * 2, 2.6 - ((t * 1.2 + a) % 1) * 2.6, -0.5 + z); d.rotation.set(t * 2 + i, i, 0); });
    ab.root.updateMatrixWorld(true);
    const m = ab.j.head.localToWorld(V(0, 0.03, 0.12));
    glints.forEach((g, i) => { const s = Math.max(0, Math.sin(t * 9 + i * 2.1)) ** 6; g.position.copy(m).add(V((i - 1) * 0.02, 0, 0.01)); g.scale.setScalar(0.01 + s * 0.06 * open); });
    const lp = lerp(1.35, 1.66, k);
    look(c, [0.15 - k * 0.1, lp + 0.05, 1.9 - k * 1.1], [0, lp, 0], t, 0.3);
    c.fov = 34 - k * 4; c.updateProjectionMatrix();
    return { bloom: 0.8, dof: { focus: c.position.distanceTo(m), aperture: 0.006, maxblur: 0.01 } };
  };
});

export const SHOTS = [Calendar, CheckIn, Soak, Tombok, NewKid, Pilot, Sag, SagWalk, Teach, Swag, Shoot, Twin, SagRow, SagLow, Catwalk, Pamer, Hang, Pedestal, Hater, Glare, Yell, Block, Puppet, Snap, GuitarShot, Smash, Surf, Pyro, Splash, Laugh, Future, Bling];
