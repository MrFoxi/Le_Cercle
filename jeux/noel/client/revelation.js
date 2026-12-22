// NOËL — la révélation : le reste du papier tombe, le couvercle se soulève, l'objet monte de la boîte dans un rai de lumière
// et des paillettes d'or ; à côté se posent la photo (un polaroïd) et la carte qui raconte le cadeau. Tout est dans la pièce.
import * as THREE from 'three';
import * as T from './textures.js';
import { creerObjet } from './objets.js';

const lisse = k => k * k * (3 - 2 * k), entre = (t, a, b) => lisse(Math.min(1, Math.max(0, (t - a) / (b - a))));
// une image : la photo fournie si elle existe, sinon l'illustration peinte
async function image(c) {
  if (c.image) { try { const im = new Image(); im.src = c.image; await im.decode(); return im; } catch { /* pas de photo : on peint */ } }
  return T.illustration(c).image;
}

export async function preparerRevelation(c, paquet) {
  const objet = creerObjet(c); objet.visible = false; paquet.interieur.add(objet);
  const im = await image(c), photo = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.285), new THREE.MeshStandardMaterial({ map: T.polaroid(c, im), roughness: 0.6, side: THREE.DoubleSide }));
  const carte = new THREE.Mesh(c.lettre ? new THREE.PlaneGeometry(0.3, 0.42) : new THREE.PlaneGeometry(0.3, 0.367), new THREE.MeshStandardMaterial({ map: c.lettre ? T.lettre(c) : T.carte(c), roughness: 0.75, side: THREE.DoubleSide, transparent: !!c.lettre, alphaTest: 0.5 }));
  photo.castShadow = carte.castShadow = true; photo.visible = carte.visible = false; photo.userData.lire = carte.userData.lire = true;
  // le rai de lumière : un cône doré, très léger, et les paillettes qui montent
  const rai = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.26, 1.4, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'uniform float uA; varying vec2 vUv; void main(){ float a = pow(vUv.y, 1.6) * (.55 + .45 * sin(vUv.x * 40.)) * uA; gl_FragColor = vec4(vec3(1., .82, .5) * a, a); }' }));
  rai.position.y = 0.55; rai.visible = false; paquet.pivot.add(rai);
  const NP = 90, pp = new Float32Array(NP * 3), vit = new Float32Array(NP); for (let i = 0; i < NP; i++) { pp[i * 3] = (Math.random() - 0.5) * 0.3; pp[i * 3 + 1] = Math.random() * 0.5; pp[i * 3 + 2] = (Math.random() - 0.5) * 0.3; vit[i] = 0.05 + Math.random() * 0.12; }
  const paillettes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pp, 3)), new THREE.PointsMaterial({ color: '#ffd889', size: 0.012, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); paillettes.visible = false; paquet.pivot.add(paillettes);
  const lumiere = new THREE.SpotLight('#ffe0a8', 0, 2.2, 0.5, 0.6, 1.5); lumiere.position.set(0, 0.9, 0.2); lumiere.target = objet; paquet.pivot.add(lumiere);
  const h = c.boite.h, depart = 0, haut = h + 0.06;
  const R = {
    objet, photo, carte, t: -1, fini: false,
    range: false,
    lancer(scene) { R.t = 0; R.range = false; objet.visible = rai.visible = paillettes.visible = true; scene.add(photo, carte); },
    // la photo et la carte se posent de part et d'autre du paquet, face à nous ; « lue » : la carte touchée vient au premier plan
    maj(dt, camera, lue) {
      if (R.t < 0) return; R.t += dt; const t = R.t;
      paquet.couvercle.rotation.x = -2.1 * entre(t, 0.5, 1.6);
      const m = entre(t, 1.3, 3.4); objet.position.y = depart + (haut - depart) * m + Math.sin(t * 1.3) * 0.008 * m; objet.rotation.y = Math.sin(t * 0.45) * 0.6; objet.scale.setScalar(0.7 + 0.3 * m);
      rai.material.uniforms.uA.value = 0.5 * entre(t, 1, 2.2) * (1 - 0.6 * entre(t, 6, 9)); lumiere.intensity = 6 * entre(t, 0.9, 2.2);
      paillettes.material.opacity = 0.9 * entre(t, 1, 2) * (1 - 0.7 * entre(t, 7, 10)); const P = paillettes.geometry.attributes.position; for (let i = 0; i < NP; i++) { let y = P.getY(i) + vit[i] * dt; if (y > 0.7) y = 0; P.setY(i, y); P.setX(i, P.getX(i) + Math.sin(t * 2 + i) * dt * 0.02); } P.needsUpdate = true;
      // la photo à gauche, la carte à droite, dans le repère de la caméra
      if (R.range) { photo.visible = carte.visible = false; return; }
      const k = entre(t, 3, 4.2); photo.visible = carte.visible = k > 0;
      for (const [o, x, y, rz] of [[photo, -0.46, -0.02, 0.08], [carte, 0.47, -0.01, -0.05]]) {
        const proche = lue === o, haut = o.geometry.parameters.height, cible = new THREE.Vector3(proche ? 0 : x, proche ? 0 : y, proche ? -haut * 1.55 : -0.95).applyMatrix4(camera.matrixWorld);
        o.position.lerp(cible, k < 1 ? 1 : Math.min(1, dt * 6)); if (k < 1) o.position.y -= (1 - k) * 0.5;
        o.quaternion.copy(camera.quaternion); o.rotateZ(proche ? 0 : rz); o.rotateY(proche ? 0 : -x * 0.5); o.scale.setScalar(k);
      }
      if (t > 4.5) R.fini = true;
    },
    // de retour sur le tapis : la boîte reste ouverte, l'objet posé dessus, la carte et la photo à ses pieds
    ranger() { R.range = true; photo.visible = carte.visible = false; rai.visible = false; paillettes.visible = false; lumiere.intensity = 0; objet.position.y = haut; objet.scale.setScalar(1); },
  };
  return R;
}
