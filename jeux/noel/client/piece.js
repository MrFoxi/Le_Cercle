// NOËL — la pièce : un salon de bois, la cheminée allumée, le sapin et ses lumières, une lampe, la neige à la fenêtre.
// Une seule lumière porte les ombres (la lampe) ; le feu éclaire et vacille ; les reflets viennent d'un intérieur tamisé.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as T from './textures.js';

const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,220,160,.55)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
export const lueur = (couleur, taille) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: couleur, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(taille); return s; };

// le feu : des langues de flamme dessinées par un shader, qui montent et se tordent
function creerFeu() {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uT; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fb(vec2 p){ return n(p)*.5 + n(p*2.03+1.7)*.25 + n(p*4.1+3.1)*.125; }
      void main(){ vec2 p = vUv; float t = uT; float d = fb(vec2(p.x*4., p.y*3. - t*2.2)) ; float forme = (1. - p.y) * smoothstep(.5, .0, abs(p.x - .5 + (d-.5)*.35*p.y)) ; float f = smoothstep(.25, .9, forme * 1.4 + d*.55 - p.y*.55);
        vec3 c = mix(vec3(.9,.18,.02), vec3(1.,.62,.18), f); c = mix(c, vec3(1.,.95,.75), smoothstep(.75, 1., f)); gl_FragColor = vec4(c * f * 1.6, f); }`,
  });
  const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.55), mat); m.position.set((i - 1.5) * 0.11, 0.28, (i % 2) * 0.05); m.rotation.y = (i - 1.5) * 0.35; g.add(m); }
  return { g, mat };
}

export function creerPiece(scene, renderer, qualite) {
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = env; scene.environmentIntensity = 0.18; pm.dispose();
  scene.background = new THREE.Color('#0b0806'); scene.fog = new THREE.Fog('#120c08', 5, 11);
  const std = (o) => new THREE.MeshStandardMaterial(o), anim = [];
  // le sol, le tapis, les murs
  const pq = T.parquet(); const sol = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), std({ ...pq, roughness: 0.62, metalness: 0 })); sol.receiveShadow = true; scene.add(sol);
  const tap = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.9).rotateX(-Math.PI / 2), std({ map: T.tapis(), roughness: 0.95 })); tap.position.set(0, 0.006, 0.15); tap.receiveShadow = true; scene.add(tap);
  const mur = (l, h, x, z, ry, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), mat); m.position.set(x, h / 2, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); return m; };
  const pp = std({ map: T.papierPeint(), roughness: 0.85 }), bs = std({ map: T.boiserie(), roughness: 0.6 });
  mur(9, 3.2, 0, -2.7, 0, pp); mur(9, 3.2, -3.3, 0, Math.PI / 2, pp); mur(9, 3.2, 3.3, 0, -Math.PI / 2, pp);
  for (const [l, x, z, ry] of [[9, 0, -2.69, 0], [9, -3.29, 0, Math.PI / 2], [9, 3.29, 0, -Math.PI / 2]]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(l, 1.05), bs); b.position.set(x, 0.525, z); b.rotation.y = ry; b.receiveShadow = true; scene.add(b); }
  // la cheminée de pierre, son manteau de bois, son foyer, ses bûches et son feu
  const pr = std({ map: T.pierre(), roughness: 0.92 }), chem = new THREE.Group(); chem.position.set(0, 0, -2.55); scene.add(chem);
  for (const [w, h, d, x, y] of [[0.42, 1.25, 0.4, -0.78, 0.625], [0.42, 1.25, 0.4, 0.78, 0.625], [1.98, 0.36, 0.4, 0, 1.07], [2.1, 0.06, 0.5, 0, 0.03]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pr); m.position.set(x, y, 0); m.castShadow = m.receiveShadow = true; chem.add(m); }
  const manteau = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.09, 0.5), std({ map: T.bois([92, 56, 32], 6), roughness: 0.5 })); manteau.position.set(0, 1.29, 0.04); manteau.castShadow = manteau.receiveShadow = true; chem.add(manteau);
  const foyer = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.9, 0.3), new THREE.MeshBasicMaterial({ color: '#120a06', side: THREE.BackSide })); // la suie : rien ne l'éclaire foyer.position.set(0, 0.46, -0.02); chem.add(foyer);
  const ec = std({ map: T.ecorce(), roughness: 0.95 }); for (const [x, ry, rz] of [[-0.18, 0.3, 0.05], [0.16, -0.25, -0.04], [0, 0.05, 0]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.62, 10), ec); b.rotation.set(0, ry, Math.PI / 2 + rz); b.position.set(x * 0.4, x === 0 ? 0.2 : 0.11, x * 0.2 + 0.02); chem.add(b); }
  const braise = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5a14', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); braise.position.set(0, 0.07, 0.02); chem.add(braise);
  const feu = creerFeu(); feu.g.position.set(0, 0.08, 0.02); chem.add(feu.g); const fl = lueur('#ff8a3a', 0.9); fl.position.set(0, 0.45, 0.15); chem.add(fl);
  const lFeu = new THREE.PointLight('#ff7a30', 3.2, 6, 1.8); lFeu.position.set(0, 0.5, 0.55); chem.add(lFeu);
  // sur le manteau : une guirlande de sapin piquée de lumières, des bougies
  const verts = std({ color: '#1d3b26', roughness: 0.85 }); for (let i = 0; i < 26; i++) { const t = i / 25, b = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6), verts); b.position.set(-1.05 + t * 2.1, 1.36 + Math.sin(t * Math.PI) * 0.01, 0.2 + Math.sin(i * 2.7) * 0.04); b.rotation.set(Math.PI / 2 + Math.sin(i) * 0.3, 0, (i % 2 ? 1 : -1) * 1.2); chem.add(b); }
  const ampoules = []; for (let i = 0; i < 14; i++) { const t = i / 13, s = lueur(i % 3 ? '#ffd08a' : '#ffb060', 0.12); s.position.set(-1 + t * 2, 1.37, 0.27); chem.add(s); ampoules.push(s); }
  const cire = std({ color: '#efe4cc', roughness: 0.6 }); for (const [x, h] of [[-0.85, 0.22], [-0.72, 0.16], [0.8, 0.2]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, h, 14), cire); c.position.set(x, 1.34 + h / 2, 0.05); c.castShadow = true; chem.add(c); const f = lueur('#ffc070', 0.14); f.position.set(x, 1.36 + h + 0.03, 0.05); chem.add(f); ampoules.push(f); }
  // le sapin : des étages de branches, des boules qui reflètent la pièce, des lumières qui scintillent, l'étoile
  const sapin = new THREE.Group(); sapin.position.set(-1.7, 0, -1.85); scene.add(sapin);
  // les étages de branches : des jupes coniques au bord déchiqueté, couvertes d'aiguilles peintes
  const tex = (() => { const r = T.alea(23), c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#0f2a18'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const px = r() * 256, py = r() * 256, a = Math.PI / 2 + (r() - 0.5) * 0.9, l = 6 + r() * 10; x.strokeStyle = `hsl(${135 + r() * 20}, ${35 + r() * 25}%, ${10 + r() * 22}%)`; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); return t; })();
  const jupe = std({ map: tex, roughness: 0.95 }); for (let k = 0; k < 7; k++) { const R = 0.82 - k * 0.11, Hh = 0.55 - k * 0.04, geo = new THREE.ConeGeometry(R, Hh, 36, 4, true), P2 = geo.attributes.position; for (let i = 0; i < P2.count; i++) { const y = P2.getY(i), bas = y < -Hh / 2 + 0.01, a = Math.atan2(P2.getZ(i), P2.getX(i)), f = bas ? 1 + 0.12 * Math.sin(a * 18 + k) + 0.06 * Math.sin(a * 41) : 1 + 0.04 * Math.sin(a * 23 + y * 30); P2.setX(i, P2.getX(i) * f); P2.setZ(i, P2.getZ(i) * f); if (bas) P2.setY(i, y - 0.04 * Math.abs(Math.sin(a * 9 + k))); } geo.computeVertexNormals(); const m = new THREE.Mesh(geo, jupe); m.position.y = 0.55 + k * 0.24 + Hh / 2; m.castShadow = true; m.material.side = THREE.DoubleSide; sapin.add(m); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), r = T.alea(17);
  // un point à la surface des branches : un étage au hasard, à une hauteur au hasard dans l'étage
  const surBranche = (a, k = Math.floor(r() * 6.9), f = 0.15 + r() * 0.7) => { const R = 0.82 - k * 0.11, Hh = 0.55 - k * 0.04, y = 0.55 + k * 0.24 + Hh * f * 0.9, rr = R * (1 - f) * 1.03 + 0.02; return [Math.cos(a) * rr, y, Math.sin(a) * rr]; };
  const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 8), ec); tronc.position.y = 0.25; sapin.add(tronc);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.3, 20), std({ color: '#6b1d22', roughness: 0.4, metalness: 0.1 })); pot.position.y = 0.15; pot.castShadow = true; sapin.add(pot);
  for (let i = 0; i < 34; i++) { const t = 0.05 + r() * 0.85, a = r() * Math.PI * 2, R = ((1 - t) * 0.75 + 0.06) * 0.62, couleur = ['#8e1520', '#c9a24a', '#d8d2c4', '#1f3c6e'][i % 4], b = new THREE.Mesh(new THREE.SphereGeometry(0.035 + r() * 0.02, 16, 12), new THREE.MeshPhysicalMaterial({ color: couleur, metalness: 0.85, roughness: 0.18, clearcoat: 1 })); b.position.set(...surBranche(a)); sapin.add(b); }
  const lumSapin = []; for (let i = 0; i < 40; i++) { const t = i / 40, a = t * Math.PI * 11, R = ((1 - t) * 0.75 + 0.06) * 0.6, s = lueur('#ffd28a', 0.11); s.position.set(...surBranche(a, Math.min(6, Math.floor(t * 7)), (t * 7) % 1)); sapin.add(s); lumSapin.push([s, r() * 6]); }
  const etoile = lueur('#ffe2a0', 0.4); etoile.position.y = 2.36; sapin.add(etoile); const lSapin = new THREE.PointLight('#ffc070', 0.9, 3.5, 2); lSapin.position.set(0.3, 1.2, 0.5); sapin.add(lSapin);
  // la lampe à pied : la seule lumière qui porte des ombres, posée sur les cadeaux
  const lampe = new THREE.SpotLight('#ffd7a0', 14, 7, 0.62, 0.65, 1.6); lampe.position.set(1.1, 2.4, 1.2); lampe.target.position.set(0, 0, 0.15); lampe.castShadow = true; lampe.shadow.mapSize.set(qualite.ombre, qualite.ombre); lampe.shadow.bias = -0.0004; lampe.shadow.normalBias = 0.02; lampe.shadow.radius = 5; scene.add(lampe, lampe.target);
  const pied = new THREE.Group(); pied.position.set(2.2, 0, -1.2); scene.add(pied); const laiton = std({ color: '#b08a4a', metalness: 0.9, roughness: 0.3 }); const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 8), laiton); tige.position.y = 0.75; pied.add(tige); const abat = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.28, 24, 1, true), std({ color: '#e8d6b0', roughness: 0.8, side: THREE.DoubleSide, emissive: '#ffb870', emissiveIntensity: 0.5 })); abat.position.y = 1.55; pied.add(abat); const la = lueur('#ffcf90', 0.9); la.position.y = 1.5; pied.add(la);
  // la fenêtre : la nuit bleue, la neige qui tombe
  const fen = new THREE.Group(); fen.position.set(3.28, 1.55, -0.6); fen.rotation.y = -Math.PI / 2; scene.add(fen);
  const nuit = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), new THREE.MeshBasicMaterial({ color: '#1a2a48' })); fen.add(nuit);
  const cadre = std({ color: '#e9e1d0', roughness: 0.5 }); for (const [w, h, x, y] of [[1.2, 0.06, 0, 0.72], [1.2, 0.06, 0, -0.72], [0.06, 1.5, 0.58, 0], [0.06, 1.5, -0.58, 0], [1.1, 0.04, 0, 0], [0.04, 1.4, 0, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), cadre); b.position.set(x, y, 0.03); fen.add(b); }
  const NF = 160, flocons = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(NF * 3).map((_, i) => (i % 3 === 0 ? (r() - 0.5) * 1.05 : i % 3 === 1 ? (r() - 0.5) * 1.35 : -0.02)), 3)), new THREE.PointsMaterial({ color: '#ffffff', size: 0.018, transparent: true, opacity: 0.85 })); fen.add(flocons);
  // la poussière dorée qui danse dans la lumière de la lampe
  const ND = 120, pous = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(ND * 3).map((_, i) => (i % 3 === 0 ? (r() - 0.5) * 3 : i % 3 === 1 ? r() * 2.2 : (r() - 0.5) * 2.5)), 3)), new THREE.PointsMaterial({ map: halo, color: '#ffd9a0', size: 0.03, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(pous);
  scene.add(new THREE.HemisphereLight('#ffd9b0', '#2a1a10', 0.18));
  return {
    sol: 0, feu: lFeu,
    maj(t, dt) {
      feu.mat.uniforms.uT.value = t; const v = 0.75 + Math.sin(t * 9.1) * 0.08 + Math.sin(t * 15.7 + 1) * 0.06 + Math.sin(t * 3.3) * 0.08; lFeu.intensity = 3.2 * v; fl.material.opacity = 0.7 + v * 0.3; braise.material.opacity = 0.4 + v * 0.2;
      for (const [s, ph] of lumSapin) s.material.opacity = 0.55 + 0.45 * Math.sin(t * 1.6 + ph); ampoules.forEach((s, i) => (s.material.opacity = 0.8 + Math.sin(t * 2 + i) * 0.2));
      const P = flocons.geometry.attributes.position; for (let i = 0; i < NF; i++) { let y = P.getY(i) - dt * (0.12 + (i % 5) * 0.02); if (y < -0.68) y = 0.68; P.setY(i, y); P.setX(i, P.getX(i) + Math.sin(t + i) * dt * 0.02); } P.needsUpdate = true;
      const D = pous.geometry.attributes.position; for (let i = 0; i < ND; i++) { D.setY(i, (D.getY(i) + dt * 0.02 + 2.2) % 2.2); D.setX(i, D.getX(i) + Math.sin(t * 0.3 + i) * dt * 0.01); } D.needsUpdate = true;
    },
  };
}
