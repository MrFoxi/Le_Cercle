// NOËL — le papier cadeau, simulé pour de vrai. Une feuille de points reliés (elle se plie mais ne s'étire pas), posée sur
// les six faces de la boîte, tenue par le scotch et par sa propre tension. Elle est prédécoupée de façon invisible en lambeaux
// aux contours irréguliers, tirés au hasard : les coutures entre lambeaux ne cèdent que là où le doigt les tend vraiment.
// Un lambeau qui ne tient plus à rien se détache et tombe. Aucun dessin ici : main.js l'affiche, les tests le jouent.

const alea = g => () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const REGLAGES = {
  ecart: 0.0025, // le papier flotte à peine au-dessus du carton
  iterations: 8, amorti: 0.988,
  couture: 0.02, pli: 0.032, // distance où une couture cède (entre lambeaux, le long d'une arête de la boîte)
  colle: [0.006, 0.014], scotch: 0.05, // distance où le papier se décolle (au hasard dans l'intervalle), et sous le scotch
  rayonPrise: 0.032, arrache: 0.2, // à cette distance du point saisi, le lambeau s'arrache
};

// une feuille autour d'une boîte de dimensions l × h × p (mètres), centrée sur l'origine
export function creerPapier({ l, h, p }, { pas = 0.025, morceaux = 70, graine = 1 } = {}) {
  const r = alea(graine), e = REGLAGES.ecart, H = [l / 2 + e, h / 2 + e, p / 2 + e];
  // les six faces : normale, deux axes, deux tailles
  const FACES = [[0, 1, 2], [0, -1, 2], [1, 2, 0], [1, -2, 0], [2, 0, 1], [2, 0, -1]].map(([ax, a, b], i) => { const s = i % 2 ? -1 : 1, A = Math.abs(a), B = Math.abs(b); return { n: ax, s, u: A, v: B, su: H[A] * 2, sv: H[B] * 2 }; });
  // 1. des points en grille légèrement brouillée, face par face ; les triangles qui les relient
  const fv = [], tris = []; // fv : { pos, uv, face }
  FACES.forEach((F, fi) => {
    const nu = Math.max(2, Math.round(F.su / pas)), nv = Math.max(2, Math.round(F.sv / pas)), base = fv.length;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const bord = i === 0 || j === 0 || i === nu || j === nv, du = bord ? 0 : (r() - 0.5) * 0.6 / nu, dv = bord ? 0 : (r() - 0.5) * 0.6 / nv, U = i / nu + du, V = j / nv + dv, P = [0, 0, 0];
      P[F.n] = H[F.n] * F.s; P[F.u] = (U - 0.5) * F.su; P[F.v] = (V - 0.5) * F.sv;
      // l'image du papier : coordonnées en mètres, déroulées face après face
      fv.push({ pos: P, uv: [U * F.su + fi * 0.37, V * F.sv + fi * 0.21], face: fi });
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1, flip = (i + j) % 2;
      // l'ordre des sommets met la face imprimée vers l'extérieur (vérifié sur la géométrie elle-même)
      const T = flip ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]];
      for (const t of T) { const [A, B, C] = t.map(k => fv[k].pos), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; tris.push(nn[F.n] * F.s > 0 ? t : [t[0], t[2], t[1]]); }
    }
  });
  // 2. les lambeaux : chaque triangle appartient à la graine la plus proche (distance un peu bruitée : des bords irréguliers)
  const graines = []; const aire = FACES.map(F => F.su * F.sv), tot = aire.reduce((a, b) => a + b);
  for (let k = 0; k < morceaux; k++) { let x = r() * tot, fi = 0; while (x > aire[fi]) x -= aire[fi++]; const F = FACES[fi], P = [0, 0, 0]; P[F.n] = H[F.n] * F.s; P[F.u] = (r() - 0.5) * F.su; P[F.v] = (r() - 0.5) * F.sv; graines.push(P); }
  const bruit = (x, y, z) => Math.sin(x * 41 + Math.sin(y * 37) * 2) * Math.sin(y * 43 + Math.sin(z * 29) * 2) * Math.sin(z * 39 + Math.sin(x * 31) * 2);
  const morceauDe = tris.map(t => { const c = [0, 1, 2].map(k => (fv[t[0]].pos[k] + fv[t[1]].pos[k] + fv[t[2]].pos[k]) / 3); let best = 0, bd = 1e9; graines.forEach((g, i) => { const d = Math.hypot(c[0] - g[0], c[1] - g[1], c[2] - g[2]) * (1 + 0.35 * bruit(c[0] + i, c[1], c[2])); if (d < bd) { bd = d; best = i; } }); return best; });
  // 3. une particule par (point, lambeau) : les lambeaux ont chacun leurs bords
  const cle = new Map(), part = []; // part : { pos, uv, face, morceau }
  const triP = tris.map((t, ti) => t.map(v => { const k = v + ':' + morceauDe[ti]; if (!cle.has(k)) { cle.set(k, part.length); part.push({ ...fv[v], morceau: morceauDe[ti] }); } return cle.get(k); }));
  const N = part.length, X = new Float32Array(N * 3), A = new Float32Array(N * 3); part.forEach((q, i) => { X.set(q.pos, i * 3); A.set(q.pos, i * 3); });
  // 4. les liens : arêtes des triangles (la feuille ne s'étire pas), et en travers des arêtes (elle résiste un peu à la flexion)
  const liens = [], vu = new Set(), arete = new Map(), d3 = (i, j) => Math.hypot(X[i * 3] - X[j * 3], X[i * 3 + 1] - X[j * 3 + 1], X[i * 3 + 2] - X[j * 3 + 2]);
  triP.forEach((t, ti) => { for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], kk = a < b ? a + ',' + b : b + ',' + a; if (!vu.has(kk)) { vu.add(kk); liens.push([a, b, d3(a, b), 1]); } if (arete.has(kk)) { const o = arete.get(kk); liens.push([c, o, d3(c, o), 0.22]); } else arete.set(kk, c); } });
  // 5. les coutures : les particules d'un même point, sur des lambeaux différents ou de part et d'autre d'une arête de la boîte
  const coutures = [], parPos = new Map(); part.forEach((q, i) => { const k = q.pos.map(v => Math.round(v * 1e4)).join(','); if (!parPos.has(k)) parPos.set(k, []); parPos.get(k).push(i); });
  for (const g of parPos.values()) for (let k = 1; k < g.length; k++) { const a = g[0], b = g[k]; coutures.push([a, b, part[a].face !== part[b].face && part[a].morceau === part[b].morceau ? REGLAGES.pli : REGLAGES.couture * (0.8 + r() * 0.5)]); }
  // 6. la colle : chaque particule tient à sa place sur la boîte, plus fort sous le scotch (bandes du dessous, et sur les deux bouts)
  const scotch = P => (Math.abs(P[1] + H[1]) < 1e-6 && Math.abs(P[2]) < 0.025) || (Math.abs(Math.abs(P[0]) - H[0]) < 1e-6 && Math.abs(P[1]) < 0.025);
  const colle = new Float32Array(N), tient = new Uint8Array(N).fill(1); part.forEach((q, i) => { colle[i] = scotch(q.pos) ? REGLAGES.scotch : REGLAGES.colle[0] + r() * (REGLAGES.colle[1] - REGLAGES.colle[0]); });
  const M = morceaux, libre = new Uint8Array(M), surface = new Float32Array(M), triM = Array.from({ length: M }, () => []);
  triP.forEach((t, ti) => { const m = morceauDe[ti]; triM[m].push(t); const [a, b, c] = t, ux = X[b * 3] - X[a * 3], uy = X[b * 3 + 1] - X[a * 3 + 1], uz = X[b * 3 + 2] - X[a * 3 + 2], vx = X[c * 3] - X[a * 3], vy = X[c * 3 + 1] - X[a * 3 + 1], vz = X[c * 3 + 2] - X[a * 3 + 2]; surface[m] += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; });
  const L = { a: new Int32Array(liens.map(x => x[0])), b: new Int32Array(liens.map(x => x[1])), r: new Float32Array(liens.map(x => x[2])), k: new Float32Array(liens.map(x => x[3])) };
  const C = { a: new Int32Array(coutures.map(x => x[0])), b: new Int32Array(coutures.map(x => x[1])), s: new Float32Array(coutures.map(x => x[2])), ok: new Uint8Array(coutures.length).fill(1) };
  const morceauP = new Int32Array(part.map(q => q.morceau)), cousu = new Int32Array(M); for (let k = 0; k < C.a.length; k++) { if (morceauP[C.a[k]] !== morceauP[C.b[k]]) { cousu[morceauP[C.a[k]]]++; cousu[morceauP[C.b[k]]]++; } }
  const tenus = new Int32Array(M); for (let i = 0; i < N; i++) tenus[morceauP[i]]++;
  const S = {
    N, X, Xp: X.slice(), A, uv: new Float32Array(part.flatMap(q => q.uv)), morceau: morceauP, triM, surface, libre, liens: L, coutures: C, colle, tient, bord: new Float32Array(N),
    taille: H, prise: null, evenements: [], dechire: 0,
    // saisir le papier au point le plus proche (repère de la boîte) ; rend faux si rien n'est assez près
    saisir(px, py, pz) {
      let best = -1, bd = 0.05; for (let i = 0; i < N; i++) { if (libre[morceauP[i]]) continue; const d = Math.hypot(X[i * 3] - px, X[i * 3 + 1] - py, X[i * 3 + 2] - pz); if (d < bd) { bd = d; best = i; } }
      if (best < 0) return false; const m = morceauP[best], R = REGLAGES.rayonPrise, pts = [];
      for (let i = 0; i < N; i++) { if (morceauP[i] !== m) continue; const d = Math.hypot(X[i * 3] - X[best * 3], X[i * 3 + 1] - X[best * 3 + 1], X[i * 3 + 2] - X[best * 3 + 2]); if (d < R) pts.push([i, 1 - d / R, X[i * 3] - X[best * 3], X[i * 3 + 1] - X[best * 3 + 1], X[i * 3 + 2] - X[best * 3 + 2]]); }
      S.prise = { pts, cible: [X[best * 3], X[best * 3 + 1], X[best * 3 + 2]], depart: [X[best * 3], X[best * 3 + 1], X[best * 3 + 2]], morceau: m }; return true;
    },
    tirer(px, py, pz) { if (S.prise) S.prise.cible = [px, py, pz]; },
    lacher() { S.prise = null; },
    // un pas de simulation ; g : la pesanteur dans le repère de la boîte (elle tourne avec le doigt)
    pas(dt, g = [0, -9.8, 0]) {
      const it = REGLAGES.iterations, am = REGLAGES.amorti, dd = dt * dt; S.dechire = 0;
      for (let i = 0; i < N; i++) { if (libre[morceauP[i]]) continue; const k = i * 3; for (let c = 0; c < 3; c++) { const x = X[k + c], v = (x - S.Xp[k + c]) * am; S.Xp[k + c] = x; X[k + c] = x + v + g[c] * dd * (tient[i] ? 0.15 : 1); } }
      for (let n = 0; n < it; n++) {
        for (let k = 0; k < L.a.length; k++) { const a = L.a[k] * 3, b = L.b[k] * 3, dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], d = Math.hypot(dx, dy, dz) || 1e-9, f = (d - L.r[k]) / d * 0.5 * L.k[k]; X[a] += dx * f; X[a + 1] += dy * f; X[a + 2] += dz * f; X[b] -= dx * f; X[b + 1] -= dy * f; X[b + 2] -= dz * f; }
        for (let k = 0; k < C.a.length; k++) { if (!C.ok[k]) continue; const a = C.a[k] * 3, b = C.b[k] * 3; for (let c = 0; c < 3; c++) { const d = (X[b + c] - X[a + c]) * 0.22; X[a + c] += d; X[b + c] -= d; } }
        for (let i = 0; i < N; i++) { if (!tient[i]) continue; const k = i * 3; for (let c = 0; c < 3; c++) X[k + c] += (A[k + c] - X[k + c]) * 0.2; }
        if (S.prise) { const [tx, ty, tz] = S.prise.cible; for (const [i, w, ox, oy, oz] of S.prise.pts) { const k = i * 3; X[k] += (tx + ox - X[k]) * w * 0.7; X[k + 1] += (ty + oy - X[k + 1]) * w * 0.7; X[k + 2] += (tz + oz - X[k + 2]) * w * 0.7; } }
        // la boîte : le papier ne passe jamais à travers le carton
        for (let i = 0; i < N; i++) { if (libre[morceauP[i]]) continue; const k = i * 3, ax = Math.abs(X[k]), ay = Math.abs(X[k + 1]), az = Math.abs(X[k + 2]), m = 0.0015; if (ax < H[0] - m && ay < H[1] - m && az < H[2] - m) { const px = H[0] - ax, py = H[1] - ay, pz = H[2] - az; if (px < py && px < pz) X[k] = Math.sign(X[k] || 1) * H[0]; else if (py < pz) X[k + 1] = Math.sign(X[k + 1] || 1) * H[1]; else X[k + 2] = Math.sign(X[k + 2] || 1) * H[2]; } }
      }
      // les coutures et la colle cèdent quand la tension qui reste après le calcul est trop forte
      for (let k = 0; k < C.a.length; k++) { if (!C.ok[k]) continue; const a = C.a[k], b = C.b[k]; if (Math.hypot(X[a * 3] - X[b * 3], X[a * 3 + 1] - X[b * 3 + 1], X[a * 3 + 2] - X[b * 3 + 2]) > C.s[k]) { C.ok[k] = 0; S.dechire++; S.bord[a] = S.bord[b] = 1; if (morceauP[a] !== morceauP[b]) { cousu[morceauP[a]]--; cousu[morceauP[b]]--; } } }
      for (let i = 0; i < N; i++) { if (!tient[i]) continue; const k = i * 3; if (Math.hypot(X[k] - A[k], X[k + 1] - A[k + 1], X[k + 2] - A[k + 2]) > colle[i]) { tient[i] = 0; tenus[morceauP[i]]--; S.evenements.push({ type: 'decolle', i }); } }
      // tiré assez loin, le lambeau finit par s'arracher : ses dernières coutures lâchent
      if (S.prise) { const [tx, ty, tz] = S.prise.cible, [dx, dy, dz] = S.prise.depart; if (Math.hypot(tx - dx, ty - dy, tz - dz) > REGLAGES.arrache) for (let k = 0; k < C.a.length; k++) if (C.ok[k] && (morceauP[C.a[k]] === S.prise.morceau) !== (morceauP[C.b[k]] === S.prise.morceau)) { C.ok[k] = 0; S.dechire++; S.bord[C.a[k]] = S.bord[C.b[k]] = 1; cousu[morceauP[C.a[k]]]--; cousu[morceauP[C.b[k]]]--; } }
      // un lambeau, ou un groupe de lambeaux encore cousus entre eux, qui ne tient plus du tout à la boîte se détache et tombe
      if (S.dechire || S.evenements.length) { const chef = Int32Array.from({ length: M }, (_, i) => i), f = i => { while (chef[i] !== i) i = chef[i] = chef[chef[i]]; return i; };
        for (let k = 0; k < C.a.length; k++) if (C.ok[k]) { const a = f(morceauP[C.a[k]]), b = f(morceauP[C.b[k]]); if (a !== b) chef[a] = b; }
        const tient2 = new Int32Array(M), tenu = new Uint8Array(M); for (let m = 0; m < M; m++) { tient2[f(m)] += tenus[m]; } if (S.prise) tenu[f(S.prise.morceau)] = 1;
        for (let m = 0; m < M; m++) if (!libre[m] && tient2[f(m)] <= 0 && !tenu[f(m)]) { libre[m] = 1; S.evenements.push({ type: 'detache', m }); } }
      if (S.prise && libre[S.prise.morceau]) S.prise = null;
    },
    // la part de la boîte que l'on voit déjà (lambeaux partis, ou soulevés loin du carton)
    decouvert() { let a = 0, t = 0; for (let m = 0; m < M; m++) { t += surface[m]; if (libre[m]) { a += surface[m]; continue; } } for (let i = 0; i < N; i++) {} let loin = 0, n = 0; for (let i = 0; i < N; i++) { if (libre[morceauP[i]]) continue; n++; const k = i * 3; if (Math.hypot(X[k] - A[k], X[k + 1] - A[k + 1], X[k + 2] - A[k + 2]) > 0.045) loin++; } return a / t + (1 - a / t) * (n ? loin / n : 0); },
    // la part du dessus (le couvercle) déjà découverte : c'est elle qui décide de la révélation
    dessus() { let n = 0, v = 0; for (let i = 0; i < N; i++) { if (Math.abs(A[i * 3 + 1] - H[1]) > 1e-5) continue; n++; const k = i * 3; if (libre[morceauP[i]] || Math.hypot(X[k] - A[k], X[k + 1] - A[k + 1], X[k + 2] - A[k + 2]) > 0.045) v++; } return n ? v / n : 0; },
    // tout le reste du papier lâche prise, d'un coup (la révélation)
    toutLacher() { tient.fill(0); tenus.fill(0); C.ok.fill(0); cousu.fill(0); S.bord.fill(1); S.prise = null; },
  };
  return S;
}

// les lambeaux détachés : ils tombent dans le monde (plus dans la boîte), freinés par l'air selon leur orientation,
// rebondissent sur le sol et sur la boîte, puis s'endorment
export function creerChute() {
  const lots = []; // { X, Xp, L, n, dort, calme }
  return {
    lots,
    // ajoute un lambeau : ses particules (positions monde), ses liens internes (indices locaux)
    ajouter(pos, liens, elan = [0, 0, 0]) { const X = Float32Array.from(pos), Xp = X.slice(); for (let i = 0; i < X.length; i += 3) for (let c = 0; c < 3; c++) Xp[i + c] -= elan[c]; const lot = { X, Xp, L: liens, dort: false, calme: 0 }; lots.push(lot); return lot; },
    // sol : hauteur du sol ; boite : { centre, axes (3 vecteurs unitaires), demi: [3] } ou null
    pas(dt, sol = 0, boite = null) {
      const dd = dt * dt;
      for (const o of lots) {
        if (o.dort) continue; const X = o.X, Xp = o.Xp, n = X.length / 3;
        // la normale moyenne du lambeau : l'air freine ce qui tombe à plat, d'où ces glissades qui virevoltent
        const a = 0, b = Math.floor(n / 2) * 3, c = (n - 1) * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nn = Math.hypot(nx, ny, nz) || 1; nx /= nn; ny /= nn; nz /= nn;
        let vit = 0;
        for (let i = 0; i < X.length; i += 3) { const vx2 = (X[i] - Xp[i]) * 0.995, vy2 = (X[i + 1] - Xp[i + 1]) * 0.995, vz2 = (X[i + 2] - Xp[i + 2]) * 0.995, vn = vx2 * nx + vy2 * ny + vz2 * nz, fr = 0.16; Xp[i] = X[i]; Xp[i + 1] = X[i + 1]; Xp[i + 2] = X[i + 2]; X[i] += vx2 - nx * vn * fr + ny * vn * 0.04; X[i + 1] += vy2 - ny * vn * fr - 9.8 * dd; X[i + 2] += vz2 - nz * vn * fr; vit = Math.max(vit, Math.hypot(vx2, vy2, vz2) / dt); }
        for (let it = 0; it < 4; it++) {
          const L = o.L; for (let k = 0; k < L.length; k += 4) { const p = L[k] * 3, q = L[k + 1] * 3, dx = X[q] - X[p], dy = X[q + 1] - X[p + 1], dz = X[q + 2] - X[p + 2], d = Math.hypot(dx, dy, dz) || 1e-9, f = (d - L[k + 2]) / d * 0.5 * L[k + 3]; X[p] += dx * f; X[p + 1] += dy * f; X[p + 2] += dz * f; X[q] -= dx * f; X[q + 1] -= dy * f; X[q + 2] -= dz * f; }
          for (let i = 0; i < X.length; i += 3) {
            if (X[i + 1] < sol + 0.002) { X[i + 1] = sol + 0.002; Xp[i] += (X[i] - Xp[i]) * 0.5; Xp[i + 2] += (X[i + 2] - Xp[i + 2]) * 0.5; } // le sol, et son frottement
            if (boite) { const dx = X[i] - boite.centre[0], dy = X[i + 1] - boite.centre[1], dz = X[i + 2] - boite.centre[2], lo = boite.axes.map(ax => ax[0] * dx + ax[1] * dy + ax[2] * dz), pen = lo.map((v, j) => boite.demi[j] + 0.003 - Math.abs(v)); if (pen[0] > 0 && pen[1] > 0 && pen[2] > 0) { const j = pen[0] < pen[1] && pen[0] < pen[2] ? 0 : pen[1] < pen[2] ? 1 : 2, s = Math.sign(lo[j]) || 1; for (let c = 0; c < 3; c++) X[i + c] += boite.axes[j][c] * pen[j] * s; } }
          }
        }
        o.calme = vit < 0.05 ? o.calme + dt : 0; if (o.calme > 0.8) o.dort = true;
      }
    },
  };
}
