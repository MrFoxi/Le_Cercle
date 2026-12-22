// NOËL — les cadeaux. Tout ce qui les concerne est ici : changer un prénom, un texte, une image ou un papier ne demande de
// toucher à rien d'autre. « image » : le chemin d'une vraie photo (dans ce dossier) ; sans elle, une illustration est peinte.
export const CADEAUX = [
  {
    id: 'corentin', prenom: 'Corentin',
    boite: { l: 0.36, h: 0.3, p: 0.34 },
    papier: { fond: '#123d2e', fond2: '#0c2c21', motif: 'sapins', or: '#d9b25a', blanc: '#efe7d2' }, // vert sapin, sapins dorés
    ruban: { couleur: '#9e1b24', reflet: '#e04a52', satin: 0.25 }, // velours rouge
    titre: 'Le Grand Prix de France MotoGP',
    sousTitre: 'Pass 4 jours au circuit Bugatti du Mans',
    description: 'Quatre jours au bord de la piste, au cœur de l’ambiance du Mans : les essais, les qualifications, et la course du dimanche.',
    infos: ['Du 13 au 16 mai 2027', 'Pass 4 jours', 'Circuit Bugatti, Le Mans'],
    legende: 'Le Mans, mai 2027',
    image: null,
    objet: 'casque',
  },
  {
    id: 'maman', prenom: 'Maman',
    boite: { l: 0.4, h: 0.2, p: 0.3 },
    papier: { fond: '#6e1424', fond2: '#520e1a', motif: 'flocons', or: '#e3c27a', blanc: '#f3ece0' }, // bordeaux, flocons d'or et de neige
    ruban: { couleur: '#c9a24a', reflet: '#f6dc96', satin: 0.6 }, // satin doré
    titre: 'Un Head Spa',
    sousTitre: 'Un rituel de soin et de détente du cuir chevelu',
    description: 'Un moment rien que pour toi : massage du cuir chevelu, soins délicats et détente profonde, dans l’esprit des rituels japonais.',
    infos: [],
    legende: 'Rien que pour toi',
    // une vraie lettre plutôt qu'une carte : chaque paragraphe à la suite ; « signature » : le prénom de qui l'écrit (facultatif)
    lettre: {
      debut: 'Ma petite maman,',
      texte: [
        'Cette année, j’avais envie de t’offrir un vrai moment rien qu’à toi. Un temps pour souffler, fermer les yeux et te laisser chouchouter, toi qui prends toujours soin de tout le monde.',
        'Je t’offre un Head Spa : un rituel venu du Japon, fait de massages du cuir chevelu, de soins délicats et d’une détente profonde, jusqu’au bout des pensées.',
        'Je te proposerai quelques adresses, et c’est toi qui choisiras celle qui te fait envie, le jour qui te plaira.',
        'Joyeux Noël. Je t’aime fort.',
      ],
      fin: 'Avec tout mon amour,',
      signature: '',
    },
    image: null,
    objet: 'spa',
  },
];
