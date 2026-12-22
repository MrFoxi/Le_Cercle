// NOËL — ce qui sort des boîtes : un casque de course pour le Grand Prix, un plateau de soin pour le Head Spa.
// Chaque objet tient dans une sphère d'environ 15 cm de rayon, son pied à l'origine.
import * as THREE from 'three';
import * as T from './textures.js';
import { lueur } from './piece.js';

const phys = o => new THREE.MeshPhysicalMaterial(o);

// la décoration du casque : bleu, blanc, rouge, un damier, l'initiale
function livree(initiale) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, 1024, 512);
  x.fillStyle = '#1b3f8f'; x.beginPath(); x.moveTo(0, 150); x.bezierCurveTo(300, 120, 600, 300, 1024, 220); x.lineTo(1024, 300); x.bezierCurveTo(600, 380, 300, 200, 0, 230); x.fill();
  x.fillStyle = '#c8202c'; x.beginPath(); x.moveTo(0, 240); x.bezierCurveTo(300, 210, 600, 390, 1024, 310); x.lineTo(1024, 360); x.bezierCurveTo(600, 440, 300, 260, 0, 290); x.fill();
  for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#f4f2ee'; x.fillRect(i * 64, 420 + j * 30, 64, 30); }
  x.fillStyle = '#c8202c'; x.font = '900 130px Georgia, serif'; x.textAlign = 'center'; x.fillText(initiale, 256, 120); x.fillText(initiale, 768, 120);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function casque(c) {
  const g = new THREE.Group(), R = 0.13;
  const coque = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40), phys({ map: livree(c.prenom[0]), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 })); coque.scale.set(0.94, 1, 1.12); coque.position.y = R; coque.rotation.y = Math.PI / 2; g.add(coque);
  // la visière fumée, un reflet d'or
  const visiere = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, 48, 24, -0.95, 1.9, 1.05, 0.75), phys({ color: '#141820', roughness: 0.05, metalness: 0.3, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, envMapIntensity: 2 })); visiere.scale.set(0.94, 1, 1.12); visiere.position.y = R; visiere.rotation.y = Math.PI / 2; g.add(visiere);
  const menton = new THREE.Mesh(new THREE.TorusGeometry(R * 0.82, R * 0.16, 16, 40, Math.PI * 0.9), phys({ color: '#f4f2ee', roughness: 0.25, clearcoat: 1 })); menton.rotation.set(Math.PI / 2 + 0.45, 0, Math.PI * 0.05); menton.scale.set(1.1, 1.25, 1); menton.position.set(0, R * 0.42, R * 0.12); g.add(menton);
  const col = new THREE.Mesh(new THREE.TorusGeometry(R * 0.72, R * 0.1, 12, 40), new THREE.MeshStandardMaterial({ color: '#1a1a1e', roughness: 0.7 })); col.rotation.x = Math.PI / 2; col.position.y = R * 0.18; g.add(col);
  const aileron = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.018, 0.05), phys({ color: '#1b3f8f', roughness: 0.3, clearcoat: 1 })); aileron.position.set(0, R * 1.86, -R * 0.9); aileron.rotation.x = 0.4; g.add(aileron);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
// le plateau de soin : serviettes roulées, huile ambrée, bougie, galets, une orchidée blanche
function spa() {
  const g = new THREE.Group(), r = T.alea(8);
  const plateau = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.2), new THREE.MeshStandardMaterial({ map: T.bois([150, 110, 70], 9), roughness: 0.5 })); plateau.position.y = 0.01; g.add(plateau);
  const eponge = new THREE.MeshStandardMaterial({ color: '#f1ece2', roughness: 1 });
  for (const [x, z, y] of [[-0.07, 0.03, 0.045], [-0.07, -0.045, 0.045], [-0.07, -0.007, 0.095]]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 24), eponge); s.rotation.z = Math.PI / 2; s.position.set(x, y, z); g.add(s); for (let k = 0; k < 2; k++) { const sp = new THREE.Mesh(new THREE.TorusGeometry(0.02 + k * 0.01, 0.0025, 6, 20), eponge); sp.rotation.y = Math.PI / 2; sp.position.set(x + 0.0655, y, z); g.add(sp); } }
  const verre = phys({ color: '#9a4a12', roughness: 0.08, transmission: 0.5, thickness: 0.02, clearcoat: 1 }), flacon = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.09, 24), verre); flacon.position.set(0.05, 0.065, -0.05); g.add(flacon);
  const bouchon = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.03, 16), new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.4 })); bouchon.position.set(0.05, 0.125, -0.05); g.add(bouchon); const poire = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.4 })); poire.position.set(0.05, 0.145, -0.05); g.add(poire);
  const bougie = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.04, 24), new THREE.MeshStandardMaterial({ color: '#efe6d4', roughness: 0.6, emissive: '#ffb060', emissiveIntensity: 0.12 })); bougie.position.set(0.1, 0.04, 0.05); g.add(bougie); const fl = lueur('#ffc070', 0.07); fl.position.set(0.1, 0.075, 0.05); g.add(fl);
  for (const [x, z, s] of [[0.03, 0.06, 1], [0.065, 0.075, 0.7], [0.0, 0.08, 0.6]]) { const ga = new THREE.Mesh(new THREE.SphereGeometry(0.022 * s, 16, 10), new THREE.MeshStandardMaterial({ color: '#5e6460', roughness: 0.35 })); ga.scale.set(1.3, 0.55, 1); ga.position.set(x, 0.026, z); g.add(ga); }
  const tige = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.12, 0.02, -0.06), new THREE.Vector3(0.12, 0.12, -0.05), new THREE.Vector3(0.09, 0.2, -0.02), new THREE.Vector3(0.04, 0.23, 0.01)]), 20, 0.003, 6), new THREE.MeshStandardMaterial({ color: '#4a5a30' })); g.add(tige);
  const petale = new THREE.MeshPhysicalMaterial({ color: '#fbf7f2', roughness: 0.5, sheen: 1, sheenColor: new THREE.Color('#ffe8f0'), side: THREE.DoubleSide });
  for (const [x, y, z] of [[0.1, 0.19, -0.03], [0.075, 0.215, -0.01], [0.045, 0.228, 0.012]]) { const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.set(-0.4, r() * 6, 0); for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.016, 12), petale); p.scale.set(0.7, 1.2, 1); p.position.set(Math.cos(k * 1.256) * 0.014, Math.sin(k * 1.256) * 0.014, 0); p.rotation.z = k * 1.256 - Math.PI / 2; f.add(p); } const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshStandardMaterial({ color: '#c8507a' })); f.add(ctr); g.add(f); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
export function creerObjet(c) { return c.objet === 'casque' ? casque(c) : spa(); }
