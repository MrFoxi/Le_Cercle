// NOËL — ce qui sort des boîtes : un casque de course pour le Grand Prix, un plateau de soin pour le Head Spa.
// Chaque objet tient dans une sphère d'environ 15 cm de rayon, son pied à l'origine.
import * as THREE from 'three';
import * as T from './textures.js';
import { lueur } from './piece.js';

const phys = o => new THREE.MeshPhysicalMaterial(o);

// la décoration du casque, en coordonnées de sphère (u : le tour, 0,25 = l'avant ; v : du sommet au cou) :
// blanc nacré, deux grandes vagues bleue et rouge, un filet d'or, l'initiale sur les flancs et à l'arrière, un damier au bas
function livree(initiale) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'), W = 2048, H = 1024;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fbfaf7'); g.addColorStop(1, '#e8e6e2'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const vague = (y0, amp, ep, col) => { x.fillStyle = col; x.beginPath(); for (let k = 0; k <= 64; k++) { const u = k / 64; x.lineTo(u * W, y0 + Math.sin((u - 0.25) * Math.PI * 2) * amp - Math.cos((u - 0.25) * Math.PI * 4) * amp * 0.35); } for (let k = 64; k >= 0; k--) { const u = k / 64; x.lineTo(u * W, y0 + ep + Math.sin((u - 0.25) * Math.PI * 2) * amp * 1.1 - Math.cos((u - 0.25) * Math.PI * 4) * amp * 0.4); } x.fill(); };
  vague(430, 120, 110, '#16357d'); vague(548, 120, 70, '#c8202c'); vague(624, 118, 10, '#d4a94a');
  x.fillStyle = '#16357d'; x.beginPath(); x.moveTo(W * 0.25 - 90, 0); x.lineTo(W * 0.25 + 90, 0); x.lineTo(W * 0.25 + 30, 300); x.lineTo(W * 0.25 - 30, 300); x.fill(); // la crête bleue sur le dessus
  for (let k = 0; k < 64; k++) for (let j = 0; j < 2; j++) { x.fillStyle = (k + j) % 2 ? '#15151a' : '#f4f2ee'; x.fillRect(k * 32, 860 + j * 32, 32, 32); }
  x.font = '900 230px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const [u, col] of [[0.5, '#c8202c'], [0.0, '#c8202c'], [1, '#c8202c'], [0.75, '#16357d']]) { x.fillStyle = col; x.fillText(initiale, u * W, u === 0.75 ? 330 : 300); x.strokeStyle = '#d4a94a'; x.lineWidth = 6; x.strokeText(initiale, u * W, u === 0.75 ? 330 : 300); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// un vrai casque intégral : une coque sculptée (calotte, arrière plongeant, mentonnière d'un seul tenant), l'ouverture des yeux
// bordée de caoutchouc, la visière fumée et irisée sur ses pivots, les aérations, l'aileron, le tour de cou rembourré
function casque(c) {
  const g = new THREE.Group(), R = 0.13, Y = R * 1.02;
  // la forme : une sphère qu'on étire vers l'avant, qu'on fait plonger à l'arrière et avancer au menton
  const forme = d => { let x = d.x * 0.9, y = d.y, z = d.z * 1.08; if (d.z < 0 && d.y < 0.2) y -= 0.16 * (-d.z) * (0.2 - d.y); if (d.z > 0 && d.y < -0.1) { z += 0.16 * d.z * (-d.y - 0.1); y -= 0.05 * d.z; } if (d.y > 0.3) z -= 0.05 * (d.y - 0.3); return new THREE.Vector3(x * R, y * R + Y, z * R); };
  const oeil = (d, a = 0.68, b = 0.3, c0 = 0.08) => d.z > 0.15 && (d.x / a) ** 4 + ((d.y - c0) / b) ** 4 < 1, cou = d => d.y < -0.62;
  const sculpter = (garder, echelle = 1) => {
    const s2 = new THREE.SphereGeometry(1, 128, 80), P = s2.attributes.position, idx = s2.index.array, d = new THREE.Vector3(), dirs = [];
    for (let k = 0; k < P.count; k++) { d.fromBufferAttribute(P, k).normalize(); dirs.push(d.clone()); const p = forme(d).sub(new THREE.Vector3(0, Y, 0)).multiplyScalar(echelle).add(new THREE.Vector3(0, Y, 0)); P.setXYZ(k, p.x, p.y, p.z); }
    const I = []; for (let k = 0; k < idx.length; k += 3) { const m = dirs[idx[k]].clone().add(dirs[idx[k + 1]]).add(dirs[idx[k + 2]]).normalize(); if (garder(m)) I.push(idx[k], idx[k + 1], idx[k + 2]); }
    s2.setIndex(I); s2.computeVertexNormals(); return s2;
  };
  // la coque : vernie, son intérieur rembourré sombre
  const vernis = phys({ map: livree(c.prenom[0]), roughness: 0.28, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide });
  vernis.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(.06, .06, .07);'); };
  const coque = new THREE.Mesh(sculpter(d => !oeil(d) && !cou(d)), vernis); g.add(coque);
  // le joint de caoutchouc autour de l'ouverture, et le bourrelet du cou
  const bord = (fn, n = 96) => { const pts = []; for (let k = 0; k < n; k++) pts.push(fn(k / n * Math.PI * 2)); return new THREE.CatmullRomCurve3(pts, true); };
  const caoutchouc = new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.75 });
  const contour = bord(t => { const ux = 0.68 * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.5, uy = 0.08 + 0.3 * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.5; return forme(new THREE.Vector3(ux, uy, Math.sqrt(Math.max(0.02, 1 - ux * ux - uy * uy))).normalize()); });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(contour, 160, 0.0055, 8, true), caoutchouc));
  const tourCou = bord(t => { const d = new THREE.Vector3(Math.cos(t) * 0.78, -0.62, Math.sin(t) * 0.78).normalize(); return forme(d); });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(tourCou, 96, 0.014, 10, true), new THREE.MeshStandardMaterial({ color: '#1c1c22', roughness: 0.95 })));
  // la visière : un peu plus grande que l'ouverture, fumée, avec un reflet irisé ; ses deux pivots
  const visiere = new THREE.Mesh(sculpter(d => oeil(d, 0.8, 0.38, 0.1), 1.022), phys({ color: '#1a1e28', roughness: 0.04, metalness: 0.2, clearcoat: 1, iridescence: 0.9, iridescenceIOR: 1.7, transparent: true, opacity: 0.72, envMapIntensity: 2.2 }));
  g.add(visiere);
  const metal = new THREE.MeshStandardMaterial({ color: '#2a2a30', metalness: 0.8, roughness: 0.35 });
  for (const sx of [-1, 1]) { const p = forme(new THREE.Vector3(sx * 0.93, 0.1, 0.35).normalize()), piv = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 20), metal); piv.position.copy(p); piv.rotation.z = Math.PI / 2; g.add(piv); }
  // les aérations : au menton, sur le dessus ; l'aileron à l'arrière
  const noir = new THREE.MeshStandardMaterial({ color: '#18181c', roughness: 0.5, metalness: 0.2 });
  const poser = (geo, d, tourne = 0) => { const p = forme(d.normalize()), m = new THREE.Mesh(geo, noir); m.position.copy(p); m.lookAt(p.clone().add(d)); m.rotateZ(tourne); g.add(m); return m; };
  poser(new THREE.BoxGeometry(0.05, 0.018, 0.012), new THREE.Vector3(0, -0.42, 1)); for (let k = 0; k < 3; k++) poser(new THREE.BoxGeometry(0.004, 0.012, 0.014), new THREE.Vector3((k - 1) * 0.12, -0.42, 1));
  for (const sx of [-1, 1]) poser(new THREE.CapsuleGeometry(0.006, 0.022, 4, 10).rotateX(Math.PI / 2).scale(1, 0.5, 1), new THREE.Vector3(sx * 0.2, 0.85, 0.45));
  const aileron = poser(new THREE.BoxGeometry(0.075, 0.006, 0.03), new THREE.Vector3(0, 0.5, -1)); aileron.material = phys({ color: '#16357d', roughness: 0.3, clearcoat: 1 }); aileron.rotateX(-0.5);
  g.rotation.y = 0.35; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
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
