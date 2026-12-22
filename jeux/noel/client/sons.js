// NOËL — le son : la musique (un fichier, voir plus bas) ; le feu qui crépite ; le papier qui se froisse et se déchire sous
// le doigt ; le ruban ; le carillon de la révélation.
// Les instruments sont ceux des Eaux de Monet, calculés note par note (aucun fichier son).
import { SR } from '/monet/instruments.js';

let ctx = null, sortie, musiqueBus, bruit, ok = false, coupe = false;
const notes = new Map(), attendues = new Set(); let luth = null;
const rnd = (a, b) => a + Math.random() * (b - a);
try { coupe = localStorage.getItem('noel-son') === '0'; } catch { /* stockage bloqué */ }

// la musique : un vrai enregistrement, déposé à côté de la page sous le nom musique.mp3 (sans lui, le site reste en bruitages)
const musique = typeof Audio !== 'undefined' ? new Audio('musique.mp3') : null; if (musique) { musique.loop = true; musique.preload = 'auto'; musique.volume = 0; }
function monter(v) { if (!musique) return; clearInterval(monter.t); monter.t = setInterval(() => { musique.volume = Math.min(v, musique.volume + 0.02); if (musique.volume >= v) clearInterval(monter.t); }, 60); }
const cle = n => `${n.i}:${n.m}:${n.i === 'harpe' ? 3 : Math.round(n.d * 4) / 4}`;
function commander(n) { const k = cle(n); if (notes.has(k) || attendues.has(k)) return; attendues.add(k); luth.postMessage({ k, inst: n.i, m: n.m, dur: n.i === 'harpe' ? 3 : Math.round(n.d * 4) / 4 }); }
// prépare les notes dès le chargement, avant même que le son soit permis
export function preparer() { if (luth) return; try { luth = new Worker('/monet/luth.js', { type: 'module' }); } catch { return; } luth.onmessage = ({ data }) => { attendues.delete(data.k); notes.set(data.k, data.d); }; for (const m of [74, 79, 83, 86, 91, 95]) commander({ i: 'harpe', m, d: 3 }); }
const tampon = d => { const b = ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); return b; };
function jouer(n, t, dest = musiqueBus, gain = 1) { const d = notes.get(cle(n)); if (!d) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = d.buffer ? (d.b ??= tampon(d)) : d; g.gain.value = n.v * gain; s.connect(g); g.connect(dest); s.start(t); }
// une salle chaleureuse : un écho court et doux
function salle() { const n = ctx.sampleRate * 1.8, b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; } const cv = ctx.createConvolver(); cv.buffer = b; return cv; }
function souffle(t, d, v, f0, f1, q = 1, type = 'bandpass', dest = sortie) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = bruit; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.01, d * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 2); s.stop(t + d + 0.05); }
function ping(t, f, d, v) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(sortie); o.start(t); o.stop(t + d + 0.05); }

let crepite = 0;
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
    ok = true; musique?.play().then(() => monter(0.55)).catch(() => { /* pas de fichier, ou le navigateur refuse : les bruitages suffisent */ }); if (musique) musique.muted = coupe;
  },
  basculer() { coupe = !coupe; try { localStorage.setItem('noel-son', coupe ? '0' : '1'); } catch { /* stockage bloqué */ } if (ok) sortie.gain.setTargetAtTime(coupe ? 0 : 0.9, ctx.currentTime, 0.15); if (musique) musique.muted = coupe; return !coupe; },
  maj(dt) {
    if (!ok) return; const t = ctx.currentTime;
    if ((crepite -= dt) <= 0) { crepite = rnd(0.05, 0.5); souffle(t, rnd(0.01, 0.04), rnd(0.02, 0.09), rnd(1500, 4000), rnd(800, 2000), 3); } // les bûches qui crépitent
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
