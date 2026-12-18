// Blog articles, French translation of blog.en.mjs. Slugs match the English source.
export default {
  index: {
    title: "Guides et astuces du simulateur — Blog Z1 Football",
    desc: "Guides du simulateur Z1 Football : probabilités des packs, composition d'un effectif équilibré et lien entre formations et chimie.",
    h1: "Blog Z1 Football : guides du simulateur",
    intro: "Guides courts et pratiques pour le simulateur Z1 Football : packs, Draft, effectifs et tactiques.",
    readMore: "Lire le guide",
    min: "min de lecture",
    play: "Jouer à Z1 Football",
  },
  cta: { title: "Essayez-le dans le simulateur", text: "Mettez cela en pratique dans votre navigateur : c'est gratuit et cela utilise des pièces de démonstration.", button: "Ouvrir le simulateur", more: "Plus de guides" },
  articles: [
    {
      slug: "how-pack-odds-work",
      title: "Probabilités des packs : comment elles fonctionnent",
      desc: "Ce que signifient les taux de tirage, pourquoi une carte rare peut demander beaucoup de packs, et comment lire la fenêtre « Pack probabilities » de Z1 Football.",
      readMin: 4, date: "2026-12-15", ctaPath: "store",
      sections: [
        { h: "Ce qu'est un taux de tirage", p: ["Chaque pack dispose d'un tableau de chances : par exemple 2 % pour une carte très bien notée et 60 % pour une carte commune. Chaque carte obtenue est un tirage aléatoire distinct, effectué dans ce tableau. Les packs précédents ne modifient pas le suivant.", "Z1 Football affiche ces chiffres dans la fenêtre « Pack probabilities » avant toute ouverture, et les probabilités affichées sont celles que le jeu utilise."] },
        { h: "Pourquoi les cartes rares semblent imprévisibles", p: ["Une chance de 2 % correspond en moyenne à 2 tirages sur 100, et non à « une carte tous les 50 packs ». Vous pouvez ouvrir 100 packs sans obtenir la carte recherchée, puis en obtenir deux d'affilée. Ces deux situations sont normales pour des tirages aléatoires."],
          h3: [{ h: "Valeur espérée, pas promesses", p: ["Considérez les probabilités comme une moyenne sur un grand nombre de packs. Elles indiquent ce à quoi vous pouvez vous attendre à long terme, jamais ce que contiendra le prochain pack."] }] },
        { h: "Comparer les packs", ul: ["Regardez la probabilité de la note qui vous intéresse, et pas seulement la note mise en avant.", "Comparez le coût d'un pack avec la proportion de cartes de valeur qu'il contient.", "Vérifiez si le pack garantit une note ou une rareté minimale."] },
        { h: "Une bonne habitude", p: ["Fixez un budget en pièces avant d'ouvrir des packs et arrêtez-vous une fois ce budget atteint. Dans Z1 Football, les pièces sont une monnaie de démonstration sans valeur monétaire : c'est un moyen sûr d'apprendre le comportement des probabilités."] },
      ],
    },
    {
      slug: "draft-squad-building-guide",
      title: "Guide du Draft : composer un onze équilibré",
      desc: "Méthode pas à pas pour le mode Draft : choisir une formation, bien utiliser le choix du capitaine et remplir chaque ligne sans point faible.",
      readMin: 5, date: "2026-12-16", ctaPath: "draft",
      sections: [
        { h: "Fonctionnement du Draft", p: ["En Draft, vous choisissez une formation, désignez un capitaine, puis remplissez chaque poste en sélectionnant une carte parmi cinq propositions. Votre onze final joue une courte phase à élimination directe ; plus vous gagnez de matchs, plus les récompenses sont importantes."] },
        { h: "Étape 1 : choisir une formation adaptée aux propositions", p: ["Une formation avec davantage de milieux offre plus de postes où une carte forte peut élever tout le collectif. Choisissez le schéma que vous connaissez le mieux ; vous en apprendrez davantage sur les schémas dans notre guide sur les formations et la chimie."] },
        { h: "Étape 2 : remplir l'axe en premier", ul: ["Le gardien et les défenseurs centraux vous protègent dans chaque match.", "Un milieu central de qualité relie la défense et l'attaque.", "Gardez les postes latéraux pour plus tard, lorsque vous saurez combien de bonnes cartes il vous manque encore."] },
        { h: "Étape 3 : éviter les points faibles", p: ["Un joueur très mal noté pénalise davantage la note de l'équipe qu'un joueur très bien noté ne l'améliore. Lorsqu'une proposition ne comporte aucune carte remarquable, choisissez l'option la plus équilibrée plutôt que de parier sur un mauvais profil."],
          h3: [{ h: "Utiliser le remplissage automatique avec prudence", p: ["Le remplissage automatique est rapide, mais il choisit au hasard. Utilisez-le pour les remplaçants et composez votre onze de départ à la main."] }] },
        { h: "Étape 4 : vérifier la chimie avant le premier match", p: ["Les joueurs du même club, de la même sélection ou du même championnat créent des liens et ajoutent de la chimie. Un petit bonus peut faire la différence dans un match serré : examinez les liens sur le terrain avant le coup d'envoi."] },
      ],
    },
    {
      slug: "formations-and-chemistry",
      title: "Formations et chimie expliquées aux débutants",
      desc: "Ce que signifient des notations comme 4-3-3 ou 4-4-2, comment la chimie relie les joueurs et comment choisir un schéma adapté à vos cartes.",
      readMin: 4, date: "2026-12-17", ctaPath: "sbc",
      sections: [
        { h: "Lire une formation", p: ["Une formation indique les joueurs ligne par ligne, de la défense à l'attaque, gardien non compris. 4-3-3 signifie quatre défenseurs, trois milieux et trois attaquants. Les mêmes onze joueurs peuvent se comporter très différemment dans un autre schéma."] },
        { h: "Schémas courants", h3: [
          { h: "4-3-3", p: ["Équilibré, avec de la largeur apportée par deux ailiers. Il nécessite un bon milieu central pour rester compact."] },
          { h: "4-4-2", p: ["Deux lignes de quatre et deux attaquants. Simple à comprendre et bon point de départ pour les débutants."] },
          { h: "5-3-2", p: ["Couverture supplémentaire en défense. Utile lorsque vos défenseurs sont plus forts que vos attaquants."] },
        ] },
        { h: "Ce qu'est la chimie", p: ["La chimie mesure le degré de connexion entre joueurs voisins : partager un club, une sélection ou un championnat renforce le lien. Z1 Football dessine les liens sur le terrain, ce qui permet de repérer facilement une connexion faible et de la corriger en un seul remplacement."] },
        { h: "Choisir un schéma pour vos cartes", ul: ["Comptez vos meilleurs joueurs par poste et choisissez la formation qui comporte les emplacements correspondants.", "Ne forcez pas une star à occuper un poste qu'elle ne joue pas.", "Testez un seul changement à la fois pour savoir ce qui a aidé."] },
        { h: "Squad Challenges et chimie", p: ["Les Squad Challenges vous demandent de soumettre des cartes répondant à certaines exigences, comme une note minimale ou un nombre donné de joueurs issus d'une même sélection. Connaître vos liens vous aide à choisir les doublons à utiliser."] },
      ],
    },
  ],
};
