// NOËL — le sapin : des centaines de rameaux d'aiguilles posés en étages, des boules de verre qui reflètent la pièce,
// une guirlande de satin doré, des lumières qui scintillent, l'étoile, le tapis de pied et quelques paquets dessous.
// Les rameaux, les boules et les lumières sont dessinés chacun d'un seul coup : la tablette ne les compte qu'une fois.
import * as THREE from 'three';
import { alea } from './textures.js';
import { lueur } from './piece.js';

const H0 = 0.32, HAUT = 2.15; // le bas et le haut du feuillage
export const rayonA = y => Math.max(0.04, 0.86 * (1 - (y - H0) / (HAUT - H0)) ** 0.92);

// un rameau : une tige brune, des aiguilles de part et d'autre, plus claires au bout (la pousse de l'année)
function rameau() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), r = alea(5);
  x.strokeStyle = '#4a3420'; x.lineWidth = 3; x.beginPath(); x.moveTo(4, 64); x.quadraticCurveTo(128, 58, 250, 66); x.stroke();
  for (let i = 0; i < 520; i++) { const t = r(), px = 8 + t * 240, py = 64 + (t - 0.5) * -6, cote = r() < 0.5 ? -1 : 1, l = (26 + r() * 22) * (1 - t * 0.35), a = cote * (0.9 + r() * 0.5) + 0.25; const clair = t > 0.78 ? 0.45 : 0.15; x.strokeStyle = `hsl(${128 + r() * 18}, ${42 + r() * 20}%, ${12 + r() * 14 + clair * 30}%)`; x.lineWidth = 1.6 + r(); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l * 0.35, py + Math.sin(a) * l); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function halo() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,230,180,.8)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

export function creerSapin(scene, qualite, position) {
  const g = new THREE.Group(), r = alea(17), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(); g.position.copy(position); scene.add(g);
  // le cœur sombre, qui bouche les trous entre les rameaux
  const coeur = new THREE.Mesh(new THREE.ConeGeometry(0.55, HAUT - H0, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#16361f', roughness: 1 })); coeur.position.y = (HAUT + H0) / 2; g.add(coeur);
  const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.5, 10), new THREE.MeshStandardMaterial({ color: '#3b2a1e', roughness: 0.95 })); tronc.position.y = 0.25; g.add(tronc);
  // les rameaux, par étages ; chacun part du tronc, s'incline vers le bas et se courbe un peu
  const geo = new THREE.PlaneGeometry(1, 0.75, 4, 1); geo.translate(0.5, 0, 0); geo.rotateX(-Math.PI / 2); const P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) - P.getX(i) ** 2 * 0.18);
  const N = qualite.basse ? 900 : 1300, mat = new THREE.MeshStandardMaterial({ map: rameau(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 }), inst = new THREE.InstancedMesh(geo, mat, N);
  for (let i = 0; i < N; i++) { const y = H0 + (HAUT - H0) * Math.pow(r(), 0.85), R = rayonA(y), a = r() * Math.PI * 2, L = R * (0.75 + r() * 0.4) + 0.08; e.set((r() - 0.5) * 2.4, -a, -(0.35 + r() * 0.5), 'YZX'); q.setFromEuler(e); v.set(Math.cos(a) * 0.04, y, Math.sin(a) * 0.04); s.set(L, 1, 0.55 + r() * 0.5); inst.setMatrixAt(i, m4.compose(v, q, s)); inst.setColorAt(i, new THREE.Color().setHSL(0, 0, 0.9 + r() * 0.5)); }
  inst.castShadow = true; g.add(inst);
  // un point sur le bord du feuillage
  const bord = (y, a, k = 0.92) => new THREE.Vector3(Math.cos(a) * rayonA(y) * k, y - rayonA(y) * 0.12, Math.sin(a) * rayonA(y) * k);
  // les boules de verre : rouge profond, or, champagne, bleu nuit, argent ; brillantes ou givrées
  const NB = 64, boules = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.9, roughness: 0.16, clearcoat: 1, envMapIntensity: 1.6 }), NB), coul = ['#9a0f1c', '#c9a24a', '#e8dcc4', '#16305e', '#b8bcc4', '#7a1020'];
  for (let i = 0; i < NB; i++) { const y = H0 + 0.08 + (HAUT - H0 - 0.25) * r(), p = bord(y, r() * Math.PI * 2, 0.96), d = 0.032 + r() * 0.03 * (1 - (y - H0) / 2); boules.setMatrixAt(i, m4.compose(p, q.identity(), s.set(d, d, d))); boules.setColorAt(i, new THREE.Color(coul[i % coul.length])); }
  boules.castShadow = true; g.add(boules);
  // la guirlande de satin doré, qui descend en spirale
  const pts = []; for (let k = 0; k <= 200; k++) { const t = k / 200, y = HAUT - 0.18 - t * (HAUT - H0 - 0.3), a = t * Math.PI * 2 * 4.2; pts.push(bord(y, a, 1.02)); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.009, 6), new THREE.MeshPhysicalMaterial({ color: '#d8b060', metalness: 0.7, roughness: 0.3, sheen: 1, sheenColor: new THREE.Color('#fff0c0') })));
  // les lumières : une seule nuée de points chauds, qui scintillent chacun à leur rythme
  const NL = qualite.basse ? 150 : 220, pos = new Float32Array(NL * 3), col = new Float32Array(NL * 3), ph = [];
  for (let i = 0; i < NL; i++) { const t = i / NL, y = HAUT - 0.12 - t * (HAUT - H0 - 0.15), p = bord(y, t * Math.PI * 2 * 9 + r() * 0.4, 0.98); p.toArray(pos, i * 3); ph.push(r() * 6.28, 0.8 + r() * 1.6); }
  const lum = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('color', new THREE.BufferAttribute(col, 3)), new THREE.PointsMaterial({ map: halo(), size: 0.07, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(lum);
  // l'étoile dorée, qui rayonne
  const forme = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, R = k % 2 ? 0.045 : 0.11; k ? forme.lineTo(Math.cos(a) * R, Math.sin(a) * R) : forme.moveTo(Math.cos(a) * R, Math.sin(a) * R); }
  const etoile = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }).center(), new THREE.MeshPhysicalMaterial({ color: '#e8c060', metalness: 1, roughness: 0.22, emissive: '#ffb040', emissiveIntensity: 0.35 })); etoile.position.y = HAUT + 0.1; g.add(etoile);
  const rayon = lueur('#ffe0a0', 0.55); rayon.position.y = HAUT + 0.1; g.add(rayon);
  const lum2 = new THREE.PointLight('#ffb860', 1.2, 3, 2); lum2.position.set(0.35, 1.1, 0.45); g.add(lum2);
  // le tapis de pied : velours rouge bordé de blanc
  const tapis = new THREE.Mesh(new THREE.CircleGeometry(0.85, 40).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#7a1420', roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#ff8a8a') })); tapis.position.y = 0.01; tapis.receiveShadow = true; g.add(tapis);
  const fourrure = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.035, 8, 48).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#efe9de', roughness: 1 })); fourrure.position.y = 0.02; g.add(fourrure);
  // quelques paquets au pied du sapin (pour le décor)
  const papiers = [['#1d3a6e', '#e8c26a'], ['#e9e1d0', '#9e1b24'], ['#7a1420', '#e8c26a'], ['#2a5a3a', '#efe7d2'], ['#c9a24a', '#7a1420']];
  [[0.55, 0.3, 0.2, 0.18, 0.22, 0.4], [0.2, 0.62, 0.26, 0.14, 0.2, -0.3], [-0.45, 0.45, 0.16, 0.24, 0.16, 0.8], [0.72, -0.15, 0.14, 0.12, 0.14, 0.2], [-0.15, 0.7, 0.18, 0.1, 0.26, 0]].forEach(([x, z, l, h, p, ry], i) => {
    const b = new THREE.Group(), [fond, ruban] = papiers[i], mp = new THREE.MeshStandardMaterial({ color: fond, roughness: 0.55, metalness: 0.1 }), mr = new THREE.MeshPhysicalMaterial({ color: ruban, roughness: 0.4, sheen: 1, sheenColor: new THREE.Color('#ffffff') });
    const boite = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), mp); boite.position.y = h / 2; boite.castShadow = boite.receiveShadow = true; b.add(boite);
    for (const [sx, sz] of [[l + 0.004, 0.025], [0.025, p + 0.004]]) { const rb = new THREE.Mesh(new THREE.BoxGeometry(sx, h + 0.004, sz), mr); rb.position.y = h / 2; b.add(rb); }
    for (const sgn of [-1, 1]) { const n = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.008, 6, 16), mr); n.scale.set(1, 0.6, 0.5); n.position.set(sgn * 0.024, h + 0.012, 0); n.rotation.z = sgn * 0.4; b.add(n); }
    b.position.set(x, 0.01, z); b.rotation.y = ry; g.add(b);
  });
  return {
    maj(t) { for (let i = 0; i < NL; i++) { const k = 0.45 + 0.55 * Math.max(0, Math.sin(t * ph[i * 2 + 1] + ph[i * 2])) ** 2; col[i * 3] = k; col[i * 3 + 1] = k * 0.82; col[i * 3 + 2] = k * 0.5; } lum.geometry.attributes.color.needsUpdate = true; rayon.material.opacity = 0.8 + Math.sin(t * 1.3) * 0.2; },
  };
}
