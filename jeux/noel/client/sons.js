// NOËL — le son : « Douce nuit » (Franz Gruber, 1818, domaine public) arrangée en boîte à musique, harpe et cordes ; le feu
// qui crépite ; le papier qui se froisse et se déchire sous le doigt ; le ruban ; le carillon de la révélation.
// Les instruments sont ceux des Eaux de Monet, calculés note par note (aucun fichier son).
import { SR } from '/monet/instruments.js';

let ctx = null, sortie, musiqueBus, bruit, ok = false, coupe = false;
const notes = new Map(), attendues = new Set(); let luth = null;
const rnd = (a, b) => a + Math.random() * (b - a);
try { coupe = localStorage.getItem('noel-son') === '0'; } catch { /* stockage bloqué */ }

// la partition : [note MIDI (do majeur), durée en croches] ; les accords, une mesure de 6/8 chacun
const AIR = [[67, 3], [69, 1], [67, 2], [64, 6], [67, 3], [69, 1], [67, 2], [64, 6], [74, 4], [74, 2], [71, 6], [72, 4], [72, 2], [67, 6], [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6], [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6], [74, 4], [74, 2], [77, 3], [74, 1], [71, 2], [72, 6], [76, 6], [72, 3], [67, 1], [64, 2], [67, 3], [65, 1], [62, 2], [60, 12]];
const ACC = { C: [48, 60, 64, 67], G: [43, 59, 62, 67], F: [41, 57, 60, 65], G7: [43, 59, 65, 67] }, GRILLE = ['C', 'C', 'C', 'C', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G7', 'G7', 'C', 'C', 'C', 'G7', 'C', 'C'];
const TON = 2, CROCHE = 0.42; // ré majeur, une croche
function partition() {
  const L = []; let t = 0;
  for (const [m, d] of AIR) { L.push({ i: 'piano', m: m + 12 + TON, t, d: Math.max(1, d * CROCHE * 0.9), v: 0.55 }); t += d * CROCHE; }
  GRILLE.forEach((a, b) => { const A = ACC[a].map(m => m + TON), t0 = b * 6 * CROCHE; L.push({ i: 'cordes', m: A[0] + 12, t: t0, d: 6 * CROCHE, v: 0.14 }, { i: 'cordes', m: A[2], t: t0, d: 6 * CROCHE, v: 0.12 }); for (let k = 0; k < 6; k++) L.push({ i: 'harpe', m: k === 0 ? A[0] : A[1 + (k % 3)], t: t0 + k * CROCHE, d: 3, v: k === 0 ? 0.4 : 0.22 }); });
  return { L, duree: t };
}
const P = partition(), cle = n => `${n.i}:${n.m}:${n.i === 'harpe' ? 3 : Math.round(n.d * 4) / 4}`;
function commander(n) { const k = cle(n); if (notes.has(k) || attendues.has(k)) return; attendues.add(k); luth.postMessage({ k, inst: n.i, m: n.m, dur: n.i === 'harpe' ? 3 : Math.round(n.d * 4) / 4 }); }
// prépare les notes dès le chargement, avant même que le son soit permis
export function preparer() { if (luth) return; try { luth = new Worker('/monet/luth.js', { type: 'module' }); } catch { return; } luth.onmessage = ({ data }) => { attendues.delete(data.k); notes.set(data.k, data.d); }; for (const n of P.L) commander(n); for (const m of [74, 79, 83, 86, 91, 95]) commander({ i: 'harpe', m, d: 3 }); }
const tampon = d => { const b = ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); return b; };
function jouer(n, t, dest = musiqueBus, gain = 1) { const d = notes.get(cle(n)); if (!d) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = d.buffer ? (d.b ??= tampon(d)) : d; g.gain.value = n.v * gain; s.connect(g); g.connect(dest); s.start(t); }
// une salle chaleureuse : un écho court et doux
function salle() { const n = ctx.sampleRate * 1.8, b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; } const cv = ctx.createConvolver(); cv.buffer = b; return cv; }
function souffle(t, d, v, f0, f1, q = 1, type = 'bandpass', dest = sortie) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = bruit; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.01, d * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 2); s.stop(t + d + 0.05); }
function ping(t, f, d, v) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(sortie); o.start(t); o.stop(t + d + 0.05); }

let prochaine = 0, crepite = 0;
export const sons = {
  get coupe() { return coupe; },
  // le premier toucher : le navigateur permet enfin le son
  ouvrir() {
    if (ctx) { ctx.resume(); return; } try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    sortie = ctx.createGain(); sortie.gain.value = coupe ? 0 : 0.9; const lim = ctx.createDynamicsCompressor(); sortie.connect(lim); lim.connect(ctx.destination);
    const ec = salle(), retour = ctx.createGain(); retour.gain.value = 0.35; ec.connect(retour); retour.connect(sortie);
    musiqueBus = ctx.createGain(); musiqueBus.gain.value = 0.5; musiqueBus.connect(sortie); musiqueBus.connect(ec);
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; bruit = nb;
    // le feu : un souffle sourd en continu
    const f = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), fg = ctx.createGain(); f.buffer = bruit; f.loop = true; fl.type = 'lowpass'; fl.frequency.value = 420; fg.gain.value = 0.05; f.connect(fl); fl.connect(fg); fg.connect(sortie); f.start();
    ok = true; prochaine = ctx.currentTime + 2.5;
  },
  basculer() { coupe = !coupe; try { localStorage.setItem('noel-son', coupe ? '0' : '1'); } catch { /* stockage bloqué */ } if (ok) sortie.gain.setTargetAtTime(coupe ? 0 : 0.9, ctx.currentTime, 0.15); return !coupe; },
  maj(dt) {
    if (!ok) return; const t = ctx.currentTime;
    if ((crepite -= dt) <= 0) { crepite = rnd(0.05, 0.5); souffle(t, rnd(0.01, 0.04), rnd(0.02, 0.09), rnd(1500, 4000), rnd(800, 2000), 3); } // les bûches qui crépitent
    // la musique : « Douce nuit », puis un long silence, puis de nouveau
    if (t > prochaine && P.L.every(n => notes.has(cle(n)))) { for (const n of P.L) jouer(n, t + 0.1 + n.t); prochaine = t + P.duree + 26; }
  },
  // le papier froissé : des grains de bruit, d'autant plus serrés que le doigt va vite
  froisse(vitesse, dt) { if (!ok) return; const n = Math.min(6, vitesse * dt * 60); for (let k = 0; k < n; k++) if (Math.random() < 0.5) souffle(ctx.currentTime + Math.random() * dt, rnd(0.015, 0.05), rnd(0.02, 0.07), rnd(2500, 6000), rnd(1500, 3500), 0.9, 'bandpass'); },
  // la déchirure : un craquement fibreux, plus long et plus fort quand plusieurs coutures cèdent à la fois
  dechire(n) { if (!ok || !n) return; const t = ctx.currentTime, v = Math.min(0.3, 0.07 + n * 0.03); souffle(t, 0.06 + Math.min(0.2, n * 0.02), v, rnd(1800, 3200), rnd(700, 1200), 1.4); for (let k = 0; k < Math.min(5, n); k++) souffle(t + k * 0.012, 0.012, v * 0.7, rnd(3000, 6000), 2000, 4); },
  detache() { if (ok) souffle(ctx.currentTime, 0.35, 0.05, 900, 300, 0.7, 'lowpass'); },
  ruban() { if (ok) { const t = ctx.currentTime; souffle(t, 0.5, 0.12, 1200, 4000, 0.8); souffle(t + 0.1, 0.4, 0.06, 3000, 800, 0.6); } },
  choix() { if (ok) { const t = ctx.currentTime; jouer({ i: 'harpe', m: 79, d: 3, v: 0.4 }, t, sortie); jouer({ i: 'harpe', m: 86, d: 3, v: 0.3 }, t + 0.12, sortie); } },
  // la révélation : une harpe qui monte, un carillon, des clochettes
  revelation() { if (!ok) return; const t = ctx.currentTime + 0.05; [74, 79, 83, 86, 91, 95].forEach((m, i) => jouer({ i: 'harpe', m, d: 3, v: 0.5 - i * 0.04 }, t + i * 0.14, sortie)); for (let k = 0; k < 14; k++) ping(t + 0.9 + k * 0.07 + Math.random() * 0.04, rnd(2200, 4800), 0.6, 0.02); souffle(t, 2.5, 0.06, 300, 1800, 0.5, 'lowpass'); },
};
