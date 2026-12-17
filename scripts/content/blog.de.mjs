// Blog articles, German translation of blog.en.mjs. Slugs match the English source.
// Same shape: index, cta, articles[{ slug, title, desc, readMin, date, ctaPath, sections }].
export default {
  index: {
    title: "Fußball-Simulator: Guides & Tipps — Z1 Football Blog",
    desc: "Guides für den Z1 Football Browser-Simulator: Packchancen, einen ausgewogenen Kader im Draft bauen und wie Formationen und Chemie zusammenspielen.",
    h1: "Z1 Football Blog: Simulator-Guides",
    intro: "Kurze, praxisnahe Guides für den Z1 Football Simulator: Packs, Draft, Kader und Taktik.",
    readMore: "Guide lesen",
    min: "Min. Lesezeit",
    play: "Z1 Football spielen",
  },
  cta: { title: "Im Simulator ausprobieren", text: "Setze das direkt im Browser um. Es ist kostenlos und nutzt Demo-Münzen.", button: "Simulator öffnen", more: "Weitere Guides" },
  articles: [
    {
      slug: "how-pack-odds-work",
      title: "So funktionieren Packchancen im Fußball-Kartensimulator",
      desc: "Was Ziehungswahrscheinlichkeiten bedeuten, warum eine seltene Karte viele Packs dauern kann und wie du das Wahrscheinlichkeitsfenster in Z1 Football liest.",
      readMin: 4, date: "2026-12-15", ctaPath: "store",
      sections: [
        { h: "Was eine Ziehungswahrscheinlichkeit ist", p: ["Jedes Pack hat eine Tabelle mit Chancen, zum Beispiel 2 % für eine Karte mit Spitzenbewertung und 60 % für eine gewöhnliche Karte. Jede Karte, die du ziehst, ist eine eigene Zufallsziehung aus dieser Tabelle. Die vorherigen Packs verändern das nächste nicht.", "Z1 Football zeigt diese Werte im Fenster „Pack probabilities“, bevor du etwas öffnest. Die angezeigten Quoten sind genau die, die das Spiel verwendet."] },
        { h: "Warum seltene Karten unberechenbar wirken", p: ["Eine Chance von 2 % bedeutet im Durchschnitt etwa 2 Treffer auf 100 Ziehungen, nicht „eine von 50 Packs“. Du kannst 100 Packs ohne Treffer öffnen und dann zweimal hintereinander einen erhalten. Beide Ergebnisse sind bei Zufallsziehungen normal."],
          h3: [{ h: "Erwartungswert, keine Versprechen", p: ["Betrachte Quoten als Durchschnitt über viele Packs. Sie zeigen, was du auf lange Sicht erwarten kannst, aber niemals, was das nächste Pack enthält."] }] },
        { h: "So vergleichst du Packs", ul: ["Achte auf die Chance für die Bewertung, die dir wichtig ist, nicht nur auf die Hauptbewertung.", "Vergleiche den Preis eines Packs mit dem Anteil wertvoller Karten darin.", "Prüfe, ob das Pack eine Mindestbewertung oder Mindestseltenheit garantiert."] },
        { h: "Eine einfache Gewohnheit", p: ["Lege vor dem Öffnen von Packs ein Münzbudget fest und hör auf, sobald du es erreicht hast. In Z1 Football sind Münzen Demo-Währung ohne Geldwert. Das ist ein sicherer Ort, um zu lernen, wie sich Wahrscheinlichkeiten verhalten."] },
      ],
    },
    {
      slug: "draft-squad-building-guide",
      title: "Draft-Guide: ausgewogene Elf aus Zufallsangeboten",
      desc: "Schritt für Schritt im Draft-Modus: Formation wählen, den Kapitän klug einsetzen und jede Linie besetzen, ohne Schwachstellen zu lassen.",
      readMin: 5, date: "2026-12-16", ctaPath: "draft",
      sections: [
        { h: "So funktioniert der Draft", p: ["Im Draft wählst du eine Formation, bestimmst einen Kapitän und besetzt dann jede Position, indem du eine Karte aus einem Fächer mit fünf Angeboten wählst. Deine fertige Elf spielt anschließend einen kurzen K.-o.-Durchlauf. Mehr Siege bringen größere Belohnungen."] },
        { h: "Schritt 1: Wähle eine Formation, die zu den Angeboten passt", p: ["Eine Formation mit mehr Mittelfeldspielern bietet dir mehr Plätze, auf denen eine starke Karte die ganze Mannschaft heben kann. Wähle die Grundordnung, die du am besten kennst. Mehr über Formationen liest du in unserem Guide zu Formationen und Chemie."] },
        { h: "Schritt 2: Besetze zuerst das Rückgrat", ul: ["Torwart und Innenverteidiger schützen dich in jedem Spiel.", "Ein starker zentraler Mittelfeldspieler verbindet Abwehr und Angriff.", "Hebe die Außenpositionen für später auf, wenn du weißt, wie viele gute Karten du noch brauchst."] },
        { h: "Schritt 3: Schwachstellen vermeiden", p: ["Ein sehr schwach bewerteter Spieler zieht das Teamrating stärker nach unten, als ein sehr stark bewerteter Spieler es nach oben hebt. Wenn ein Fächer keine herausragende Karte bietet, nimm die ausgewogenste Option, statt bei einem schlechten Fit zu zocken."],
          h3: [{ h: "Automatisches Füllen mit Bedacht", p: ["Das automatische Füllen ist schnell, wählt aber zufällig aus. Nutze es für die Ersatzbank und wähle deine Startelf von Hand."] }] },
        { h: "Schritt 4: Prüfe die Chemie vor dem ersten Spiel", p: ["Spieler aus demselben Verein, Land oder derselben Liga verbinden sich und erzeugen Chemie. Ein kleiner Bonus kann ein knappes Spiel entscheiden. Schau dir daher die Verbindungen auf dem Spielfeld an, bevor du anpfeifst."] },
      ],
    },
    {
      slug: "formations-and-chemistry",
      title: "Formationen und Chemie einfach erklärt für Einsteiger",
      desc: "Was Zahlen wie 4-3-3 und 4-4-2 bedeuten, wie Chemie Spieler verbindet und wie du eine Formation wählst, die zu deinen Karten passt.",
      readMin: 4, date: "2026-12-17", ctaPath: "sbc",
      sections: [
        { h: "Eine Formation lesen", p: ["Eine Formation listet die Spieler reihenweise von der Abwehr bis zum Angriff auf, ohne Torwart. 4-3-3 bedeutet vier Verteidiger, drei Mittelfeldspieler und drei Stürmer. Dieselben elf Spieler können in einer anderen Grundordnung ganz anders agieren."] },
        { h: "Gängige Formationen", h3: [
          { h: "4-3-3", p: ["Ausgewogen, mit Breite durch zwei Flügelspieler. Sie braucht einen guten zentralen Mittelfeldspieler, damit sie kompakt bleibt."] },
          { h: "4-4-2", p: ["Zwei Viererketten und zwei Stürmer. Leicht zu verstehen und ein guter Ausgangspunkt für Einsteiger."] },
          { h: "5-3-2", p: ["Zusätzliche Absicherung hinten. Nützlich, wenn deine Verteidiger stärker sind als deine Stürmer."] },
        ] },
        { h: "Was Chemie ist", p: ["Chemie misst, wie gut benachbarte Spieler zusammenpassen: Ein gemeinsamer Verein, ein gemeinsames Land oder eine gemeinsame Liga stärkt die Verbindung. Z1 Football zeichnet die Verbindungen auf dem Spielfeld ein, sodass eine schwache Verbindung leicht zu erkennen und mit einem Tausch zu beheben ist."] },
        { h: "Die passende Formation für deine Karten", ul: ["Zähle deine besten Spieler nach Position und wähle die Formation mit passenden Plätzen.", "Zwinge keinen Star auf eine Position, auf der er nicht spielt.", "Teste jeweils nur eine Änderung, damit du weißt, was geholfen hat."] },
        { h: "Squad Challenges und Chemie", p: ["Bei Squad Challenges musst du Karten abgeben, die Anforderungen erfüllen, etwa eine Mindestbewertung oder eine bestimmte Anzahl Spieler aus einem Land. Wenn du deine Verbindungen kennst, fällt dir leichter, welche Doppelkarten du einsetzen kannst."] },
      ],
    },
  ],
};
