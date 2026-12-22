// NOËL — un paquet : la boîte de carton et son couvercle, le papier (simulé, voir papier-sim.js), le ruban et son nœud,
// l'étiquette au prénom. Les lambeaux arrachés quittent le paquet et tombent dans la pièce.
import * as THREE from 'three';
import { creerPapier } from './papier-sim.js';
import * as T from './textures.js';

const CARTON = (() => { let m; return () => (m ??= new THREE.MeshStandardMaterial({ map: T.carton(), roughness: 0.85, side: THREE.DoubleSide })); })();
// le papier : imprimé dehors, blanc dedans, des bords fibreux là où il est déchiré
function matierePapier(c) {
  const tex = T.papierCadeau(c.papier, c.prenom.length * 7 + 3);
  const m = new THREE.MeshStandardMaterial({ map: tex.map, metalnessMap: tex.metalnessMap, metalness: 0.85, roughness: 0.42, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBord; varying float vBord;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBord = aBord;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBord;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(.86, .83, .77);\nfloat fibre = fract(sin(dot(floor(vMapUv * 260.), vec2(12.9898, 78.233))) * 43758.5453);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .9, .84), smoothstep(.82, .97, vBord + fibre * .08));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (!gl_FrontFacing || vBord > .85) metalnessFactor = 0.;');
  };
  return m;
}
function matiereRuban(R) { return new THREE.MeshPhysicalMaterial({ color: R.couleur, roughness: 0.42, sheen: 1, sheenColor: new THREE.Color(R.reflet), sheenRoughness: 0.35, clearcoat: R.satin, clearcoatRoughness: 0.3 }); }

export function creerPaquet(c, graine = 1) {
  const { l, h, p } = c.boite, racine = new THREE.Group(), pivot = new THREE.Group(); racine.add(pivot); pivot.position.y = h / 2;
  // la boîte, ouverte en haut, et son couvercle monté sur une charnière à l'arrière
  const cache = new THREE.MeshBasicMaterial({ visible: false }), corps = new THREE.Mesh(new THREE.BoxGeometry(l - 0.004, h - 0.004, p - 0.004), [CARTON(), CARTON(), cache, CARTON(), CARTON(), CARTON()]); corps.castShadow = corps.receiveShadow = true; pivot.add(corps);
  const fond = new THREE.Mesh(new THREE.PlaneGeometry(l - 0.01, p - 0.01).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3a2a1a', roughness: 1 })); fond.position.y = -h / 2 + 0.006; pivot.add(fond);
  const charniere = new THREE.Group(); charniere.position.set(0, h / 2 - 0.002, -p / 2); pivot.add(charniere);
  const couvercle = new THREE.Mesh(new THREE.BoxGeometry(l, 0.05, p), CARTON()); couvercle.position.set(0, -0.022, p / 2); couvercle.castShadow = true; charniere.add(couvercle);
  // le papier
  const S = creerPapier(c.boite, { graine }), geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(S.X.slice(), 3), bord = new THREE.BufferAttribute(S.bord.slice(), 1);
  geo.setAttribute('position', pos); geo.setAttribute('uv', new THREE.BufferAttribute(S.uv, 2)); geo.setAttribute('aBord', bord);
  const indexer = () => { const I = []; S.triM.forEach((t, m) => { if (!S.libre[m]) for (const [a, b, cc] of t) I.push(a, b, cc); }); geo.setIndex(I); geo.computeVertexNormals(); };
  indexer(); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.2); const matP = matierePapier(c), papier = new THREE.Mesh(geo, matP); papier.castShadow = true; papier.receiveShadow = true; pivot.add(papier);
  // le ruban : deux bandes qui se croisent, le nœud, l'étiquette
  const ruban = new THREE.Group(), mr = matiereRuban(c.ruban), mb = mr.clone(), o = 0.0065, w = 0.038, e = 0.0025; pivot.add(ruban);
  const bande = (sx, sy, sz, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mb); b.position.set(x, y, z); b.castShadow = true; ruban.add(b); };
  bande(w, e, p + 2 * o, 0, h / 2 + o, 0); bande(w, e, p + 2 * o, 0, -h / 2 - o, 0); bande(w, h + 2 * o, e, 0, 0, p / 2 + o); bande(w, h + 2 * o, e, 0, 0, -p / 2 - o);
  bande(l + 2 * o, e, w, 0, h / 2 + o + 0.0006, 0); bande(l + 2 * o, e, w, 0, -h / 2 - o - 0.0006, 0); bande(e, h + 2 * o, w, l / 2 + o, 0, 0); bande(e, h + 2 * o, w, -l / 2 - o, 0, 0);
  const noeud = new THREE.Group(); noeud.position.y = h / 2 + o; ruban.add(noeud);
  for (const s of [-1, 1]) { const boucle = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 10, 28), mr); boucle.scale.set(1, 0.62, 0.45); boucle.position.set(s * 0.042, 0.03, 0); boucle.rotation.set(0, 0, s * 0.35); boucle.castShadow = true; noeud.add(boucle); const pan = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.002, 0.11), mr); pan.position.set(s * 0.03, 0.004, 0.05); pan.rotation.set(0.15, s * 0.5, 0); noeud.add(pan); }
  const cœur = new THREE.Mesh(new THREE.SphereGeometry(0.019, 16, 12), mr); cœur.scale.set(1, 0.8, 0.9); cœur.position.y = 0.018; noeud.add(cœur);
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.075), new THREE.MeshStandardMaterial({ map: T.etiquette(c.prenom), roughness: 0.8, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 })); tag.rotation.set(-Math.PI / 2 + 0.12, 0, -0.35); tag.position.set(0.06, 0.006, 0.1); tag.castShadow = true; noeud.add(tag);
  const ficelle = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.08, 4), new THREE.MeshStandardMaterial({ color: '#c8a06a' })); ficelle.position.set(0.025, 0.012, 0.045); ficelle.rotation.set(Math.PI / 2, 0, -0.9); noeud.add(ficelle);
  // ce qu'on trouve dans la boîte : posé par revelation.js
  const interieur = new THREE.Group(); interieur.position.y = -h / 2 + 0.01; pivot.add(interieur);
  const P = {
    c, racine, pivot, papier, S, ruban, noeud, touchable: [corps, papier, couvercle, cœur], rubanMis: true, fondu: 0, couvercle: charniere, interieur, ouvert: false, attente: 0, debris: [],
    // le ruban se relâche : les bandes glissent et s'effacent, le nœud tombe à côté du paquet avec l'étiquette
    denouer(scene) {
      if (!P.rubanMis) return; P.rubanMis = false; scene.attach(noeud); mb.transparent = true; P.fondu = 1;
      const a = noeud.position.clone(), qa = noeud.quaternion.clone(), b = new THREE.Vector3(); racine.getWorldPosition(b); b.x += (b.x < 0 ? -1 : 1) * (l / 2 + 0.16); b.z += 0.18; b.y = 0.012;
      const qb = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.random() * 6, 0)); P.chuteRuban = { t: 0, a, b, qa, qb };
    },
    // un pas : le papier (s'il bouge), le ruban qui tombe ; g : la pesanteur, déjà tournée dans le repère du paquet
    maj(dt, g, actif) {
      if (P.chuteRuban) { const C = P.chuteRuban; C.t = Math.min(1, C.t + dt / 1.1); const k = C.t, s = k * k * (3 - 2 * k); noeud.position.lerpVectors(C.a, C.b, s); noeud.position.y += Math.sin(k * Math.PI) * 0.16; noeud.quaternion.slerpQuaternions(C.qa, C.qb, s); if (C.t >= 1) P.chuteRuban = null; }
      if (P.fondu > 0) { P.fondu = Math.max(0, P.fondu - dt / 0.6); mb.opacity = P.fondu; ruban.scale.setScalar(1 + (1 - P.fondu) * 0.06); if (!P.fondu) ruban.visible = false; }
      // le papier dort quand personne n'y touche : la tablette se repose
      if (!actif && !S.prise) { P.attente += dt; if (P.attente > 1.5) return []; } else P.attente = 0;
      // des pas fixes d'un soixantième de seconde : la colle tient quelle que soit la cadence (au pire, le papier ralentit)
      P.reste = Math.min((P.reste ?? 0) + dt, 2 / 60); let d = 0; while (P.reste >= 1 / 60) { P.reste -= 1 / 60; S.pas(1 / 60, g); d += S.dechire; } S.dechire = d; const ev = S.evenements.splice(0);
      pos.array.set(S.X); pos.needsUpdate = true; if (S.dechire) { bord.array.set(S.bord); bord.needsUpdate = true; }
      if (ev.some(x => x.type === 'detache')) indexer(); else geo.computeVertexNormals();
      return ev;
    },
    // le lambeau m quitte le paquet : ses points passent dans le monde, avec leur élan
    lambeau(m) {
      papier.updateWorldMatrix(true, false); const idx = [], map = new Map(); for (let i = 0; i < S.N; i++) if (S.morceau[i] === m) { map.set(i, idx.length); idx.push(i); }
      const v = new THREE.Vector3(), w = new THREE.Vector3(), X = new Float32Array(idx.length * 3), V = new Float32Array(idx.length * 3);
      idx.forEach((i, k) => { v.fromArray(S.X, i * 3).applyMatrix4(papier.matrixWorld); w.fromArray(S.Xp, i * 3).applyMatrix4(papier.matrixWorld); v.toArray(X, k * 3); v.clone().sub(w).toArray(V, k * 3); });
      const L = []; for (let k = 0; k < S.liens.a.length; k++) { const a = map.get(S.liens.a[k]), b = map.get(S.liens.b[k]); if (a !== undefined && b !== undefined) L.push(a, b, S.liens.r[k], S.liens.k[k]); }
      const I = []; for (const [a, b, cc] of S.triM[m]) I.push(map.get(a), map.get(b), map.get(cc));
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(X.slice(), 3)); g2.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(idx.flatMap(i => [S.uv[i * 2], S.uv[i * 2 + 1]])), 2)); g2.setAttribute('aBord', new THREE.BufferAttribute(Float32Array.from(idx.map(i => S.bord[i])), 1)); g2.setIndex(I); g2.computeVertexNormals();
      const mesh = new THREE.Mesh(g2, matP); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
      let elan = [0, 0, 0]; for (let k = 0; k < V.length; k += 3) { elan[0] += V[k]; elan[1] += V[k + 1]; elan[2] += V[k + 2]; } elan = elan.map(x => x / idx.length);
      return { mesh, X, L, elan };
    },
    // l'enveloppe du paquet, pour que les lambeaux ne la traversent pas en tombant
    boite() { pivot.updateWorldMatrix(true, false); const e2 = pivot.matrixWorld.elements; const ax = [[e2[0], e2[1], e2[2]], [e2[4], e2[5], e2[6]], [e2[8], e2[9], e2[10]]].map(a => { const n = Math.hypot(...a); return a.map(x => x / n); }); return { centre: [e2[12], e2[13], e2[14]], axes: ax, demi: [l / 2 + 0.003, h / 2 + 0.003, p / 2 + 0.003] }; },
  };
  return P;
}
