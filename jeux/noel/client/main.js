// NOËL — la boucle de l'expérience : l'introduction, le choix d'un cadeau, sa manipulation au doigt (tourner, saisir,
// tirer, déchirer), la chute des lambeaux, la révélation, le retour aux autres paquets. Un seul paquet ouvert à la fois.
import * as THREE from 'three';
import { creerPiece, lueur } from './piece.js';
import { creerPaquet } from './paquet.js';
import { creerChute } from './papier-sim.js';
import { preparerRevelation } from './revelation.js';
import { CADEAUX } from './cadeaux.js';
import { sons, preparer } from './sons.js';

const $ = s => document.querySelector(s), params = new URLSearchParams(location.search), mobile = matchMedia('(pointer: coarse)').matches;
const qualite = { basse: mobile || params.has('basse'), ombre: mobile ? 1024 : 2048 };
const toile = $('#scene'), renderer = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.85; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
let dpr = Math.min(devicePixelRatio || 1, qualite.basse ? 1.5 : 2);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.05, 30);
const VUE = { pos: new THREE.Vector3(0, 1.08, 2.05), cible: new THREE.Vector3(0, 0.32, 0.05) }, INTRO = { pos: new THREE.Vector3(0, 0.72, -1.25), cible: new THREE.Vector3(0, 0.5, -2.55) };
camera.position.copy(INTRO.pos); camera.lookAt(INTRO.cible);
preparer(); // les notes de musique se calculent pendant le chargement
await Promise.all(['64px "Great Vibes"', '40px "Cormorant Garamond"', 'italic 40px "Cormorant Garamond"', '600 40px "Cormorant Garamond"', '42px "Dancing Script"'].map(f => document.fonts.load(f).catch(() => {})));
const piece = creerPiece(scene, renderer, qualite), chute = creerChute();

// les paquets sur le tapis, bien espacés pour le doigt
const PLACES = CADEAUX.length === 3 ? [[-0.62, 0.2, 0.35], [0, -0.05, -0.1], [0.62, 0.2, -0.3]] : [[-0.4, 0.14, 0.3], [0.43, 0.2, -0.28]];
const paquets = await Promise.all(CADEAUX.map(async (c, i) => {
  const P = creerPaquet(c, i * 7 + 3), [x, z, ry] = PLACES[i]; P.racine.position.set(x, 0.006, z); P.racine.rotation.y = ry; scene.add(P.racine);
  P.repos = { pos: P.racine.position.clone(), quat: P.racine.quaternion.clone() }; P.rev = await preparerRevelation(c, P);
  P.halo = lueur('#ffd8a0', 0.9); P.halo.position.set(x, 0.02, z); P.halo.material.opacity = 0; scene.add(P.halo);
  return P;
}));
// pour la révélation, le paquet recule et descend un peu : l'objet qui en sort doit rester dans le cadre
const posePresentation = P => VUE.pos.clone().add(VUE.cible.clone().sub(VUE.pos).normalize().multiplyScalar(1.3)).sub(new THREE.Vector3(0, P.c.boite.h / 2 + 0.16, 0));
const POSE = VUE.pos.clone().add(VUE.cible.clone().sub(VUE.pos).normalize().multiplyScalar(0.92));

/* ---------- Les états ---------- */
let etat = 'intro', actif = null, lue = null, anim = null, introT = -1, debutDechire = false; const debris = [];
const dire = (txt) => { const e = $('#indice'); if (e.dataset.t === txt) return; e.dataset.t = txt; e.classList.remove('on'); setTimeout(() => { e.textContent = txt; e.classList.toggle('on', !!txt); }, 250); };
const montrerRetour = v => $('#retour').classList.toggle('on', v);
// un déplacement en douceur du paquet (position du paquet, orientation du pivot)
function deplacer(P, pos, quat, duree, fin) { anim = { P, t: 0, duree, p0: P.racine.position.clone(), p1: pos, q0: P.racine.quaternion.clone(), q1: quat, fin }; }
function prendre(P) {
  actif = P; etat = P.ouvert ? 'revele' : 'manip'; sons.choix(); lue = null; montrerRetour(true);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0)); P.pivot.quaternion.identity();
  deplacer(P, P.ouvert ? posePresentation(P) : POSE.clone().sub(new THREE.Vector3(0, P.c.boite.h / 2, 0)), q, 0.9, () => { if (P.ouvert) { P.rev.t = 4.3; P.rev.range = false; P.rev.objet.visible = true; } });
  dire(P.ouvert ? 'Touche la carte pour la lire' : 'Fais tourner le cadeau avec ton doigt · Maintiens et tire sur le papier pour le déchirer');
}
function reposer() {
  const P = actif; if (!P || anim) return; actif = null; etat = 'choix'; lue = null; montrerRetour(false); if (P.ouvert) P.rev.ranger(); P.S.lacher();
  const q = P.repos.quat.clone(); deplacer(P, P.repos.pos.clone(), q, 0.9, () => { P.pivot.quaternion.slerp(new THREE.Quaternion(), 1); });
  dire(paquets.every(p => p.ouvert) ? 'Joyeux Noël !' : 'Choisis ton cadeau');
}
$('#retour').addEventListener('click', e => { e.stopPropagation(); reposer(); });
$('#son').addEventListener('click', e => { e.stopPropagation(); sons.ouvrir(); $('#son').classList.toggle('coupe', !sons.basculer()); });
$('#son').classList.toggle('coupe', sons.coupe);
function reveler(P) {
  P.ouvert = true; etat = 'revele'; if (P.rubanMis) P.denouer(scene); P.S.toutLacher(); P.attente = 0; P.rev.lancer(scene); sons.revelation();
  anim = { P, t: 0, duree: 1.4, p0: P.racine.position.clone(), p1: posePresentation(P), q0: P.racine.quaternion.clone(), q1: P.racine.quaternion.clone(), pq0: P.pivot.quaternion.clone() };
  setTimeout(() => dire('Touche la carte pour la lire'), 4500);
}

/* ---------- Le doigt ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ptrs = new Map(); let mode = null, plan = null, vitDoigt = 0, rot = { x: 0, y: 0 };
const viser = (x, y) => { const r = toile.getBoundingClientRect(); ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); return ray; };
const tourner = (dx, dy) => { if (!actif) return; const P = actif.pivot, qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dx * 0.009), droite = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), qx = new THREE.Quaternion().setFromAxisAngle(droite, dy * 0.009); P.quaternion.premultiply(qy).premultiply(qx); rot = { x: dx * 0.009, y: dy * 0.009 }; };
toile.addEventListener('pointerdown', e => {
  sons.ouvrir(); toile.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() });
  if (ptrs.size > 1) { if (actif) actif.S.lacher(); mode = 'tourne'; return; }
  if (!actif || anim) return; rot = { x: 0, y: 0 }; viser(e.clientX, e.clientY);
  if (etat === 'manip') {
    const cibles = [actif.papier, ...(actif.rubanMis ? actif.noeud.children : [])], h = ray.intersectObjects(cibles, false)[0];
    if (h && h.object !== actif.papier) { mode = 'ruban'; return; }
    if (h) { const loc = actif.papier.worldToLocal(h.point.clone()); if (actif.S.saisir(loc.x, loc.y, loc.z)) { mode = 'saisie'; plan = new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), h.point); actif.attente = 0; return; } }
  }
  mode = 'tourne';
});
toile.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (mode === 'tourne') tourner(ptrs.size > 1 ? dx / 2 : dx, ptrs.size > 1 ? dy / 2 : dy);
  else if (mode === 'saisie') { const w = viser(e.clientX, e.clientY).ray.intersectPlane(plan, new THREE.Vector3()); if (w) { const loc = actif.papier.worldToLocal(w); actif.S.tirer(loc.x, loc.y, loc.z); } vitDoigt = Math.hypot(dx, dy); }
  else if (mode === 'ruban' && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 30) { actif.denouer(scene); sons.ruban(); mode = null; }
});
const fin = e => {
  const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if (!p) return;
  if (mode === 'saisie') actif?.S.lacher();
  const tap = Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 14 && performance.now() - p.t0 < 700;
  if (tap && !anim) {
    viser(e.clientX, e.clientY);
    if (etat === 'choix') { const h = ray.intersectObjects(paquets.flatMap(q => [...q.touchable, q.rev.objet]), true)[0]; if (h) prendre(paquets.find(q => { let o = h.object; while (o) { if (o === q.racine) return true; o = o.parent; } return false; })); } // pas de paillettes ni de rai : les points se touchent de trop loin
    else if (etat === 'revele' && actif) { const h = ray.intersectObjects([actif.rev.photo, actif.rev.carte], false)[0]; lue = h ? (lue === h.object ? null : h.object) : null; if (h) sons.choix(); dire(lue ? 'Touche-la encore pour la reposer' : 'Touche la carte pour la lire'); }
    else if (etat === 'manip' && mode === 'ruban') { actif.denouer(scene); sons.ruban(); }
  }
  if (!ptrs.size) mode = null; vitDoigt = 0;
};
toile.addEventListener('pointerup', fin); toile.addEventListener('pointercancel', fin);

/* ---------- L'introduction ---------- */
$('#intro').addEventListener('click', () => {
  if (introT >= 0) return; sons.ouvrir(); introT = 0; $('#intro').classList.add('parti');
  document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
});

/* ---------- La boucle ---------- */
function retailler() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.5 ? 48 : 42; camera.updateProjectionMatrix(); }
addEventListener('resize', retailler); retailler();
const DT_MAX = params.has('debug') ? +params.get('dtmax') || 0.05 : 0.05; // les essais automatiques, sur une machine lente, avancent à grands pas
const q = new THREE.Quaternion(), g = new THREE.Vector3(), lisse = k => k * k * (3 - 2 * k); let dernier = performance.now(), cumul = 0, images = 0, controle = 0;
function image(ms) {
  requestAnimationFrame(image); const dt = Math.min(DT_MAX, (ms - dernier) / 1000); dernier = ms; const t = ms / 1000;
  piece.maj(t, dt); sons.maj(dt);
  // l'arrivée : du coin du feu jusqu'au tapis
  if (introT >= 0 && etat === 'intro') { introT += dt; const k = lisse(Math.min(1, introT / 5)); camera.position.lerpVectors(INTRO.pos, VUE.pos, k); camera.lookAt(new THREE.Vector3().lerpVectors(INTRO.cible, VUE.cible, k)); if (k >= 1) { etat = 'choix'; dire('Choisis ton cadeau'); } }
  if (anim) { const A = anim; A.t = Math.min(1, A.t + dt / A.duree); const k = lisse(A.t); A.P.racine.position.lerpVectors(A.p0, A.p1, k); A.P.racine.position.y += Math.sin(k * Math.PI) * 0.06; A.P.racine.quaternion.slerpQuaternions(A.q0, A.q1, k); if (A.pq0) A.P.pivot.quaternion.slerpQuaternions(A.pq0, new THREE.Quaternion(), k); if (A.t >= 1) { anim = null; A.fin?.(); } }
  // un peu d'élan quand on lâche le paquet qu'on faisait tourner
  if (actif && mode !== 'tourne' && !anim && (Math.abs(rot.x) + Math.abs(rot.y) > 1e-4)) { tourner(rot.x / 0.009 * 0.92, rot.y / 0.009 * 0.92); }
  for (const P of paquets) {
    P.pivot.getWorldQuaternion(q).invert(); g.set(0, -9.8, 0).applyQuaternion(q);
    const ev = P.maj(dt, [g.x, g.y, g.z], P === actif && (mode === 'saisie' || P.ouvert && P.rev.t < 3)), S = P.S;
    for (const x of ev) if (x.type === 'detache') { const L = P.lambeau(x.m); scene.add(L.mesh); debris.push({ lot: chute.ajouter(L.X, L.L, L.elan), mesh: L.mesh }); if (!P.ouvert) sons.detache(); }
    if (P === actif && S.dechire) { sons.dechire(S.dechire); if (!debutDechire) { debutDechire = true; dire('Continue ! Découvre le dessus de la boîte'); } if (P.rubanMis) { P.denouer(scene); sons.ruban(); } }
    if (P === actif && mode === 'saisie') sons.froisse(vitDoigt / 6, dt);
    P.rev.maj(dt, camera, P === actif ? lue : null);
    P.halo.material.opacity = etat === 'choix' && !P.ouvert && P !== actif ? 0.25 + Math.sin(t * 2.2) * 0.12 : 0;
  }
  if (actif && etat === 'manip' && !anim && (controle += dt) > 0.3) { controle = 0; if (actif.S.dessus() > 0.62 || actif.S.decouvert() > 0.42) reveler(actif); }
  // les lambeaux qui tombent
  chute.pas(dt, 0.008, actif ? actif.boite() : null);
  for (const d of debris) if (!d.lot.dort || !d.fige) { const a = d.mesh.geometry.attributes.position; a.array.set(d.lot.X); a.needsUpdate = true; d.mesh.geometry.computeVertexNormals(); d.fige = d.lot.dort; }
  // la tablette a du mal ? on dessine moins de pixels
  cumul += dt; images++; if (cumul > 2) { const fps = images / cumul; if (fps < 40 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); retailler(); } cumul = 0; images = 0; }
  renderer.render(scene, camera);
}
requestAnimationFrame(image);
$('#pret').textContent = 'Touche l’écran pour entrer'; $('#intro').classList.add('pret');
if (params.has('debug')) window.noel = { paquets, debris, chute, camera, scene, get etat() { return etat; }, get mode() { return mode; }, get anim() { return anim; }, get actif() { return paquets.indexOf(actif); }, ptrs, entrer: () => { introT = 4.99; $('#intro').classList.add('parti'); }, prendre, reposer, reveler };
