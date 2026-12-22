// NOËL — toutes les matières sont peintes par le code sur des toiles : le parquet, le tapis, la pierre de la cheminée, le
// papier peint, le carton, les papiers cadeaux (avec leur dorure), les étiquettes, les cartes et les images des cadeaux.
import * as THREE from 'three';

const alea = g => () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const SCRIPT = '"Great Vibes", "Segoe Script", cursive', SERIF = '"Cormorant Garamond", Georgia, serif';
function toile(w, h, dessin, { srgb = true, rep = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); dessin(x, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
}
const grain = (x, w, h, r, n, a, col) => { x.fillStyle = col; for (let i = 0; i < n; i++) { x.globalAlpha = r() * a; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } x.globalAlpha = 1; };

// le parquet de chêne : des lames de teintes voisines, leur fil, leurs joints
export function parquet() {
  const r = alea(3), lames = 8, bruts = [];
  const coul = toile(1024, 1024, (x, w, h) => {
    for (let i = 0; i < lames; i++) {
      const X = i * w / lames; let y = -r() * 300;
      while (y < h) {
        const L = 300 + r() * 360, t = [[112, 72, 42], [122, 80, 47], [106, 68, 40], [128, 85, 50]][Math.floor(r() * 4)], v = (r() - 0.5) * 10; bruts.push([X, y, L]);
        x.fillStyle = `rgb(${t[0] + v},${t[1] + v},${t[2] + v})`; x.fillRect(X, y, w / lames, L);
        for (let k = 0; k < 26; k++) { x.strokeStyle = `rgba(${50 + r() * 30},${28 + r() * 20},${16},${0.08 + r() * 0.16})`; x.lineWidth = 0.6 + r() * 1.6; x.beginPath(); const ox = X + r() * w / lames; x.moveTo(ox, y); for (let s = 0; s <= 10; s++) x.lineTo(ox + Math.sin(s * 0.9 + k) * (2 + r() * 3), y + L * s / 10); x.stroke(); }
        x.fillStyle = 'rgba(30,18,10,.85)'; x.fillRect(X, y, w / lames, 2); y += L;
      }
      x.fillStyle = 'rgba(30,18,10,.9)'; x.fillRect(X, 0, 2, h);
    }
    grain(x, w, h, r, 9000, 0.12, '#2a180c');
  }, { rep: [8, 8] });
  const rug = toile(512, 512, (x, w, h) => { x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h); for (const [X, y, L] of bruts) { const s = w / 1024; x.fillStyle = `rgb(${140 + r() * 60},${140 + r() * 60},${140 + r() * 60})`; x.fillRect(X * s, y * s, w / lames, L * s); } x.fillStyle = '#ffffff'; for (const [X, y] of bruts) { x.fillRect(X * w / 1024, y * w / 1024, w / lames, 2); } }, { srgb: false, rep: [8, 8] });
  return { map: coul, roughnessMap: rug };
}

// le tapis : laine bordeaux, bordure crème à motifs, une trame serrée
export function tapis() {
  const r = alea(9);
  return toile(1024, 768, (x, w, h) => {
    x.fillStyle = '#5a1a20'; x.fillRect(0, 0, w, h);
    const cadre = (m, col, e) => { x.strokeStyle = col; x.lineWidth = e; x.strokeRect(m, m, w - m * 2, h - m * 2); };
    cadre(30, '#d9c49a', 22); cadre(64, '#2b3a33', 10); cadre(84, '#c9a35a', 4);
    for (let i = 0; i < 40; i++) { const t = i / 40; for (const [px, py] of [[w * t, 30], [w * t, h - 30]]) { x.fillStyle = '#7a2b2e'; x.beginPath(); x.moveTo(px, py - 8); x.lineTo(px + 8, py); x.lineTo(px, py + 8); x.lineTo(px - 8, py); x.fill(); } }
    for (let y = 0; y < h; y += 3) { x.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.06})`; x.fillRect(0, y, w, 1); }
    grain(x, w, h, r, 30000, 0.18, '#000');
  });
}

// la pierre de la cheminée : des moellons blonds, joints creux
export function pierre() {
  const r = alea(21);
  return toile(1024, 1024, (x, w, h) => {
    x.fillStyle = '#2e2620'; x.fillRect(0, 0, w, h); let y = 0;
    while (y < h) { const H = 70 + r() * 50; let X = -r() * 80; while (X < w) { const L = 110 + r() * 120, t = 95 + r() * 45; x.fillStyle = `rgb(${t},${t * 0.92},${t * 0.8})`; x.beginPath(); x.roundRect(X + 4, y + 4, L - 8, H - 8, 10); x.fill(); const g = x.createLinearGradient(X, y, X, y + H); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.22)'); x.fillStyle = g; x.fill(); X += L; } y += H; }
    grain(x, w, h, r, 40000, 0.25, '#3a3028');
  }, { rep: [1.4, 1.4] });
}

// le mur : boiserie vert profond en bas, papier peint à motifs damassés en haut
export function papierPeint() {
  const r = alea(5);
  return toile(512, 512, (x, w, h) => {
    x.fillStyle = '#23382f'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(201,163,90,.22)';
    for (const [cx, cy] of [[128, 128], [384, 384], [384, 128], [128, 384]]) { x.save(); x.translate(cx, cy); for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(30, -40, 60, -20, 40, -80); x.bezierCurveTo(20, -60, 10, -30, 0, 0); x.fill(); } x.beginPath(); x.arc(0, 0, 12, 0, 7); x.fill(); x.restore(); }
    grain(x, w, h, r, 8000, 0.15, '#0e1a15');
  }, { rep: [6, 3] });
}
export function boiserie() {
  const r = alea(8);
  return toile(512, 512, (x, w, h) => { x.fillStyle = '#5b3a24'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) { x.strokeStyle = 'rgba(30,18,10,.7)'; x.lineWidth = 6; x.strokeRect(i * 256 + 24, 40, 208, 432); x.strokeStyle = 'rgba(255,220,170,.12)'; x.lineWidth = 2; x.strokeRect(i * 256 + 30, 46, 196, 420); } for (let k = 0; k < 80; k++) { x.strokeStyle = `rgba(30,18,10,${0.05 + r() * 0.1})`; x.lineWidth = 1; x.beginPath(); const X = r() * w; x.moveTo(X, 0); x.lineTo(X + Math.sin(k) * 6, h); x.stroke(); } }, { rep: [6, 1] });
}
// le bois du manteau de cheminée, des bûches, du plateau
export function bois(teinte = [110, 70, 40], g = 4) {
  const r = alea(g);
  return toile(512, 128, (x, w, h) => { x.fillStyle = `rgb(${teinte})`; x.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { x.strokeStyle = `rgba(30,18,10,${0.06 + r() * 0.14})`; x.lineWidth = 0.8 + r() * 1.4; x.beginPath(); const y = r() * h; x.moveTo(0, y); for (let s = 0; s <= 16; s++) x.lineTo(w * s / 16, y + Math.sin(s * 0.7 + k) * 3); x.stroke(); } }, { rep: [1, 1] });
}
export function ecorce() {
  const r = alea(14);
  return toile(256, 256, (x, w, h) => { x.fillStyle = '#3b2a1e'; x.fillRect(0, 0, w, h); for (let k = 0; k < 120; k++) { x.strokeStyle = `rgba(${90 + r() * 40},${70 + r() * 30},${50},${0.4})`; x.lineWidth = 1 + r() * 3; x.beginPath(); const X = r() * w; x.moveTo(X, 0); for (let s = 0; s <= 8; s++) x.lineTo(X + (r() - 0.5) * 10, h * s / 8); x.stroke(); } }, { rep: [2, 1] });
}
// le carton de la boîte : kraft fibreux
export function carton() {
  const r = alea(31);
  return toile(512, 512, (x, w, h) => { x.fillStyle = '#b88d5c'; x.fillRect(0, 0, w, h); grain(x, w, h, r, 20000, 0.25, '#6e4c2a'); grain(x, w, h, r, 6000, 0.2, '#e8c89a'); for (let k = 0; k < 40; k++) { x.strokeStyle = `rgba(90,60,30,${r() * 0.15})`; x.beginPath(); const y = r() * h; x.moveTo(0, y); x.lineTo(w, y + (r() - 0.5) * 20); x.stroke(); } });
}

// le papier cadeau : un fond profond, des sapins ou des flocons, la dorure (qui brille : carte de métal à part)
export function papierCadeau(P, graine = 1) {
  const r = alea(graine), W = 1024, motifs = [];
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) motifs.push([(i + (j % 2) * 0.5) * W / 7 + (r() - 0.5) * 30, j * W / 7 + 70 + (r() - 0.5) * 30, 0.75 + r() * 0.5, r()]);
  // un sapin en trois étages, son tronc et son étoile (le contour d'or, le cœur plein ou vide)
  const sapin = (x, cx, cy, s, or, rempli) => {
    x.save(); x.translate(cx, cy); x.scale(s, s); x.lineWidth = 3; x.strokeStyle = or; x.fillStyle = rempli; x.lineJoin = 'round';
    const pts = [[0, -46], [22, -18], [10, -20], [32, 6], [15, 4], [44, 34], [-44, 34], [-15, 4], [-32, 6], [-10, -20], [-22, -18]];
    x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = or; x.fillRect(-5, 34, 10, 12); x.beginPath(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; x.lineTo(Math.cos(a) * 9, -54 + Math.sin(a) * 9); x.lineTo(Math.cos(a + Math.PI / 5) * 4, -54 + Math.sin(a + Math.PI / 5) * 4); } x.fill(); x.restore();
  };
  const flocon = (x, cx, cy, s, col) => { x.save(); x.translate(cx, cy); x.scale(s, s); x.strokeStyle = col; x.lineWidth = 3.2; x.lineCap = 'round'; for (let k = 0; k < 6; k++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -34); for (const y of [-14, -24]) { x.moveTo(0, y); x.lineTo(9, y - 8); x.moveTo(0, y); x.lineTo(-9, y - 8); } x.stroke(); } x.restore(); };
  const peindre = (x, metal) => {
    if (!metal) { const g = x.createLinearGradient(0, 0, W, W); g.addColorStop(0, P.fond); g.addColorStop(1, P.fond2); x.fillStyle = g; x.fillRect(0, 0, W, W); grain(x, W, W, alea(graine + 7), 12000, 0.08, '#000'); } else { x.fillStyle = '#000'; x.fillRect(0, 0, W, W); }
    for (const [cx, cy, s, k] of motifs) {
      for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) {
        if (P.motif === 'sapins') sapin(x, cx + dx, cy + dy, s, metal ? '#fff' : P.or, metal ? (k < 0.5 ? '#fff' : '#000') : k < 0.5 ? P.or : 'rgba(0,0,0,0)');
        else flocon(x, cx + dx, cy + dy, s, metal ? (k < 0.55 ? '#fff' : '#000') : k < 0.55 ? P.or : P.blanc);
      }
      // des points de neige ou d'or entre les motifs
      x.fillStyle = metal ? '#fff' : P.or; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc((cx + 50 + i * 23) % W, (cy + 60 + i * 17) % W, 2.4, 0, 7); x.fill(); }
    }
  };
  const map = toile(W, W, x => peindre(x, false), { rep: [3.2, 3.2] }), metal = toile(W, W, x => peindre(x, true), { srgb: false, rep: [3.2, 3.2] });
  return { map, metalnessMap: metal };
}

// l'étiquette : un carton kraft, son œillet, une ficelle, le prénom à la plume
export function etiquette(prenom) {
  const r = alea(prenom.length * 13);
  return toile(512, 256, (x, w, h) => {
    x.fillStyle = '#e2c99c'; x.beginPath(); x.moveTo(70, 0); x.lineTo(w, 0); x.lineTo(w, h); x.lineTo(70, h); x.lineTo(0, h * 0.72); x.lineTo(0, h * 0.28); x.closePath(); x.fill(); grain(x, w, h, r, 6000, 0.25, '#8a6a40');
    x.strokeStyle = 'rgba(120,80,40,.6)'; x.lineWidth = 3; x.setLineDash([8, 7]); x.strokeRect(96, 22, w - 120, h - 44); x.setLineDash([]);
    x.fillStyle = '#f2e6cc'; x.beginPath(); x.arc(46, h / 2, 18, 0, 7); x.fill(); x.strokeStyle = '#a07a3c'; x.lineWidth = 5; x.stroke();
    x.fillStyle = '#3a1e14'; x.font = `112px ${SCRIPT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(prenom, w / 2 + 40, h / 2 + 8);
  });
}

// les images des cadeaux, en attendant de vraies photos
export function illustration(c) {
  return toile(768, 576, (x, w, h) => {
    if (c.objet === 'casque') {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1c2a4a'); g.addColorStop(0.55, '#d8734a'); g.addColorStop(1, '#f3c07a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#2b2a30'; x.beginPath(); x.moveTo(-40, h); x.bezierCurveTo(w * 0.2, h * 0.62, w * 0.55, h * 0.6, w + 40, h * 0.78); x.lineTo(w + 40, h); x.fill();
      for (let i = 0; i < 18; i++) { const t = i / 18, px = -40 + t * (w + 80), py = h - (h - h * 0.66) * Math.sin(t * Math.PI * 0.9) * 1.02; x.fillStyle = i % 2 ? '#e8e2d8' : '#c8302a'; x.fillRect(px, py - 8, (w + 80) / 18, 10); }
      x.fillStyle = '#121216'; x.save(); x.translate(w * 0.58, h * 0.66); x.rotate(-0.55); x.beginPath(); x.ellipse(0, 0, 70, 22, 0, 0, 7); x.fill(); for (const dx of [-52, 52]) { x.beginPath(); x.arc(dx, 18, 22, 0, 7); x.fill(); } x.beginPath(); x.arc(-10, -26, 16, 0, 7); x.fill(); x.restore();
      x.fillStyle = 'rgba(255,255,255,.92)'; x.font = `700 92px ${SERIF}`; x.textAlign = 'left'; x.fillText('LE MANS', 40, 120); x.font = `italic 36px ${SERIF}`; x.fillText('Grand Prix de France · Pass 4 jours', 44, 170);
    } else {
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#e9e2d6'); g.addColorStop(1, '#b9cfc8'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) { x.strokeStyle = `rgba(80,120,115,${0.25 - i * 0.03})`; x.lineWidth = 3; x.beginPath(); x.ellipse(w * 0.62, h * 0.7, 60 + i * 46, 18 + i * 14, 0, 0, 7); x.stroke(); }
      x.save(); x.translate(w * 0.62, h * 0.64); for (let k = 0; k < 8; k++) { x.rotate(Math.PI / 4); x.fillStyle = k % 2 ? '#f3c6c8' : '#f8dfe0'; x.beginPath(); x.ellipse(0, -40, 18, 46, 0, 0, 7); x.fill(); } x.fillStyle = '#e8c070'; x.beginPath(); x.arc(0, 0, 16, 0, 7); x.fill(); x.restore();
      for (const [px, s] of [[0.2, 1], [0.3, 0.7], [0.12, 0.6]]) { x.fillStyle = '#7d8580'; x.beginPath(); x.ellipse(w * px, h * 0.82, 50 * s, 26 * s, 0, 0, 7); x.fill(); }
      x.fillStyle = '#3d5a55'; x.font = `120px ${SCRIPT}`; x.textAlign = 'left'; x.fillText('Head Spa', 40, 150); x.font = `italic 34px ${SERIF}`; x.fillText('Un moment rien que pour toi', 48, 200);
    }
  });
}
// le polaroïd : l'image et sa légende manuscrite, sur un carton blanc
export function polaroid(c, image) {
  return toile(640, 760, (x, w, h) => {
    x.fillStyle = '#f7f4ee'; x.fillRect(0, 0, w, h); grain(x, w, h, alea(5), 4000, 0.06, '#000');
    x.drawImage(image, 36, 36, w - 72, (w - 72) * 0.75); x.strokeStyle = 'rgba(0,0,0,.15)'; x.strokeRect(36, 36, w - 72, (w - 72) * 0.75);
    x.fillStyle = '#2a2420'; x.font = `64px ${SCRIPT}`; x.textAlign = 'center'; x.fillText(c.titre.replace(/^(Le |Un )/, ''), w / 2, h - 110, w - 60);
  });
}
// la carte : le parchemin où l'on lit le cadeau
export function carte(c) {
  return toile(900, 1100, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, 100, w / 2, h / 2, 700); g.addColorStop(0, '#fbf3e1'); g.addColorStop(1, '#e8d3a8'); x.fillStyle = g; x.fillRect(0, 0, w, h); grain(x, w, h, alea(12), 14000, 0.08, '#6e5030');
    x.strokeStyle = '#b8954e'; x.lineWidth = 3; x.strokeRect(30, 30, w - 60, h - 60); x.lineWidth = 1; x.strokeRect(42, 42, w - 84, h - 84);
    x.fillStyle = '#7a1a22'; x.textAlign = 'center'; x.font = `56px ${SCRIPT}`; x.fillText('Pour ' + c.prenom, w / 2, 130);
    x.fillStyle = '#2a1e16'; let y = 230; x.font = `600 64px ${SERIF}`; for (const l of couper(x, c.titre, w - 160)) { x.fillText(l, w / 2, y); y += 70; }
    x.font = `italic 38px ${SERIF}`; x.fillStyle = '#5a4430'; for (const l of couper(x, c.sousTitre, w - 180)) { x.fillText(l, w / 2, y); y += 46; }
    y += 20; x.strokeStyle = '#b8954e'; x.beginPath(); x.moveTo(w / 2 - 120, y); x.lineTo(w / 2 + 120, y); x.stroke(); x.fillStyle = '#b8954e'; x.beginPath(); x.arc(w / 2, y, 6, 0, 7); x.fill(); y += 70;
    x.fillStyle = '#2a1e16'; x.font = `38px ${SERIF}`; for (const l of couper(x, c.description, w - 180)) { x.fillText(l, w / 2, y); y += 50; }
    y += 30; x.font = `italic 36px ${SERIF}`; x.fillStyle = '#4a3a2a'; for (const l of c.infos) { x.fillText('✦  ' + l, w / 2, y); y += 52; }
    x.fillStyle = '#7a1a22'; x.font = `64px ${SCRIPT}`; x.fillText('Joyeux Noël', w / 2, h - 90);
  });
}
function couper(x, t, larg) { const mots = t.split(' '), l = []; let cur = ''; for (const m of mots) { const essai = cur ? cur + ' ' + m : m; if (x.measureText(essai).width > larg && cur) { l.push(cur); cur = m; } else cur = essai; } if (cur) l.push(cur); return l; }
export { alea };
