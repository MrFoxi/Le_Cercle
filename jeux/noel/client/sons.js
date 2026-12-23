// NOËL — le son : uniquement la musique, le fichier musique.mp3 posé à côté de la page, en boucle.
// Elle démarre en douceur au premier toucher (les navigateurs mobiles refusent le son avant) ; le bouton ♪ la coupe.
const musique = new Audio('musique.mp3'); musique.loop = true; musique.preload = 'auto'; musique.volume = 0;
let coupe = false, lancee = false;
try { coupe = localStorage.getItem('noel-son') === '0'; } catch { /* stockage bloqué */ }
musique.muted = coupe;
function monter() { clearInterval(monter.t); monter.t = setInterval(() => { musique.volume = Math.min(0.7, musique.volume + 0.02); if (musique.volume >= 0.7) clearInterval(monter.t); }, 60); }

export const sons = {
  get coupe() { return coupe; },
  ouvrir() { if (lancee) return; lancee = true; musique.play().then(monter).catch(() => { lancee = false; }); }, // refusé : on réessaiera au prochain toucher
  basculer() { coupe = !coupe; musique.muted = coupe; try { localStorage.setItem('noel-son', coupe ? '0' : '1'); } catch { /* stockage bloqué */ } return !coupe; },
};
