// NOËL : le papier se tient sur la boîte, se déchire sous le doigt, ses lambeaux se détachent et tombent
import test from 'node:test';
import assert from 'node:assert';
import { creerPapier, creerChute, REGLAGES } from './client/papier-sim.js';
import { CADEAUX } from './client/cadeaux.js';

const BOITE = { l: 0.36, h: 0.26, p: 0.3 };
const fini = S => S.X.every(Number.isFinite);

test('la feuille habille toute la boîte, en lambeaux irréguliers, sans trou', () => {
  const S = creerPapier(BOITE, { graine: 3 });
  assert.ok(S.N > 800 && S.N < 4000, S.N + ' particules');
  const aire = [...S.surface].reduce((a, b) => a + b), boite = 2 * ((BOITE.l + 0.005) * (BOITE.h + 0.005) + (BOITE.h + 0.005) * (BOITE.p + 0.005) + (BOITE.l + 0.005) * (BOITE.p + 0.005));
  assert.ok(Math.abs(aire - boite) / boite < 0.01, 'la feuille couvre exactement la boîte');
  const tailles = [...S.surface].filter(a => a > 0); assert.ok(tailles.length > 50, tailles.length + ' lambeaux'); assert.ok(Math.max(...tailles) < 0.08, 'aucun lambeau démesuré');
  // toutes les particules sont posées sur la surface de la boîte
  for (let i = 0; i < S.N; i++) { const d = [0, 1, 2].map(c => Math.abs(Math.abs(S.X[i * 3 + c]) - S.taille[c])); assert.ok(Math.min(...d) < 1e-5, 'particule hors de la surface'); }
});

test('laissé tranquille, le papier reste en place, même boîte retournée', () => {
  const S = creerPapier(BOITE, { graine: 4 }); const X0 = S.X.slice();
  for (let i = 0; i < 300; i++) S.pas(1 / 60, i < 150 ? [0, -9.8, 0] : [0, 9.8, 0]);
  assert.ok(fini(S)); let max = 0; for (let i = 0; i < S.X.length; i++) max = Math.max(max, Math.abs(S.X[i] - X0[i])); assert.ok(max < 0.006, 'le papier a glissé de ' + max.toFixed(4));
  assert.strictEqual([...S.libre].filter(Boolean).length, 0, 'aucun lambeau ne tombe tout seul'); assert.ok(S.decouvert() < 0.02);
});

test('tirer sur le papier le soulève, le déchire, et finit par en détacher des lambeaux', () => {
  const S = creerPapier(BOITE, { graine: 5 }); const H = S.taille;
  assert.ok(S.saisir(0.05, H[1], 0.02), 'on attrape le dessus'); const m = S.prise.morceau;
  let dechire = 0; for (let k = 0; k < 90; k++) { S.tirer(0.05 + k * 0.004, H[1] + 0.004 + k * 0.005, 0.02 + k * 0.002); S.pas(1 / 60); dechire += S.dechire; }
  assert.ok(fini(S)); assert.ok(dechire > 3, dechire + ' coutures rompues'); const i0 = S.prise?.pts[0]?.[0];
  if (S.prise) assert.ok(S.X[i0 * 3 + 1] > H[1] + 0.1, 'le papier suit le doigt');
  assert.ok(S.libre[m] || [...S.libre].some(Boolean) || dechire > 6, 'le lambeau tenu se détache ou le papier est bien entamé');
  S.lacher(); for (let k = 0; k < 120; k++) S.pas(1 / 60);
  // tirer plusieurs fois, à plusieurs endroits : le paquet se découvre
  for (let essai = 0; essai < 40 && S.decouvert() < 0.6; essai++) { const a = essai * 2.4, px = Math.cos(a) * H[0] * 0.7, pz = Math.sin(a) * H[2] * 0.7; if (!S.saisir(px, H[1], pz) && !S.saisir(H[0], Math.cos(a) * H[1] * 0.6, pz)) continue; for (let k = 0; k < 60; k++) { S.tirer(px * (1 + k * 0.03), H[1] + k * 0.008, pz * (1 + k * 0.03)); S.pas(1 / 60); } S.lacher(); for (let k = 0; k < 20; k++) S.pas(1 / 60); }
  assert.ok(S.decouvert() > 0.18, 'découvert : ' + S.decouvert().toFixed(2)); assert.ok([...S.libre].filter(Boolean).length >= 5, 'des lambeaux se sont détachés');
  assert.ok(S.evenements.some(e => e.type === 'detache'));
});

test('un toucher bref ne détache rien : il faut vraiment tirer', () => {
  const S = creerPapier(BOITE, { graine: 6 }); const H = S.taille; S.saisir(0, H[1], 0); for (let k = 0; k < 10; k++) { S.tirer(0, H[1] + 0.003, 0); S.pas(1 / 60); } S.lacher(); for (let k = 0; k < 60; k++) S.pas(1 / 60);
  assert.strictEqual([...S.libre].filter(Boolean).length, 0);
});

test('les lambeaux tombent, virevoltent, se posent sur le sol et s’endorment', () => {
  const C = creerChute(), pos = [], liens = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) pos.push(i * 0.02, 1, j * 0.02); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { liens.push(j * 4 + i, j * 4 + i + 1, 0.02, 1); liens.push(i * 4 + j, (i + 1) * 4 + j, 0.02, 1); }
  const o = C.ajouter(pos, liens); let t = 0; while (!o.dort && t < 20) { C.pas(1 / 60, 0); t += 1 / 60; }
  assert.ok(o.dort, 'endormi'); assert.ok(t > 0.6, 'il a mis du temps à tomber : ' + t.toFixed(2) + ' s'); for (let i = 1; i < o.X.length; i += 3) assert.ok(o.X[i] >= 0.0019 && o.X[i] < 0.02, 'posé sur le sol');
});

test('le calcul tient dans le budget d’une tablette', () => {
  const S = creerPapier(BOITE, { graine: 7 }); const t = performance.now(); for (let i = 0; i < 120; i++) S.pas(1 / 60); const ms = (performance.now() - t) / 120;
  assert.ok(ms < 4, ms.toFixed(2) + ' ms par pas'); // sur la tablette, compter environ trois fois plus
});

test('les cadeaux : un prénom, une boîte, un papier, une présentation complète', () => {
  assert.ok(CADEAUX.length >= 2 && CADEAUX.length <= 3);
  for (const c of CADEAUX) { for (const k of ['id', 'prenom', 'titre', 'description']) assert.ok(c[k], c.id + ' : ' + k); assert.ok(c.boite.l > 0.15 && c.boite.h > 0.1 && c.boite.p > 0.15); assert.ok(c.papier && c.ruban && c.objet); assert.ok(Array.isArray(c.infos)); }
  assert.strictEqual(new Set(CADEAUX.map(c => c.id)).size, CADEAUX.length);
});
