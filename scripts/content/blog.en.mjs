// Blog articles, English source. Slugs are shared by every language. Each file
// blog.<lang>.mjs exports { index: { title, desc, h1, intro }, articles: [{ slug, title, desc, readMin, sections }] }
// section = { h, p?: [..], ul?: [..], h3?: [{ h, p }] }.  cta = text of the link block at the end.
export default {
  index: {
    title: "Football Simulator Guides & Tips — Z1 Football Blog",
    desc: "Guides for the Z1 Football browser simulator: how pack odds work, how to draft a balanced squad and how formations and chemistry fit together.",
    h1: "Z1 Football blog: simulator guides",
    intro: "Short, practical guides for the Z1 Football simulator: packs, Draft, squads and tactics.",
    readMore: "Read the guide",
    min: "min read",
    play: "Play Z1 Football",
  },
  cta: { title: "Try it in the simulator", text: "Put this into practice in your browser — it is free and uses demo coins.", button: "Open the simulator", more: "More guides" },
  articles: [
    {
      slug: "how-pack-odds-work",
      title: "How pack odds work in a football card simulator",
      desc: "What drop probabilities mean, why a rare card can still take many packs, and how to read the odds window before you open a pack in Z1 Football.",
      readMin: 4, date: "2026-12-15", ctaPath: "store",
      sections: [
        { h: "What a drop probability is", p: ["Every pack has a table of chances: for example 2% for a top-rated card and 60% for a common one. Each card you pull is a separate random draw from that table. The previous packs do not change the next one.", "Z1 Football shows these numbers in the Pack probabilities window before you open anything, and the odds shown are the odds the game uses."] },
        { h: "Why rare cards feel unpredictable", p: ["A 2% chance means about 2 draws in 100 on average, not “one in every 50 packs”. You can open 100 packs without a hit and then see two in a row. Both outcomes are normal for random draws."],
          h3: [{ h: "Expected value, not promises", p: ["Think of odds as an average over many packs. They tell you what to expect over time, never what the next pack will contain."] }] },
        { h: "How to compare packs", ul: ["Look at the chance of the rating you care about, not only the headline rating.", "Compare the cost of a pack with the share of valuable cards inside it.", "Check whether the pack guarantees a minimum rating or rarity."] },
        { h: "A simple habit", p: ["Set a coin budget before you open packs and stop when you reach it. In Z1 Football coins are demo currency with no cash value, so it is a safe place to learn how probabilities behave."] },
      ],
    },
    {
      slug: "draft-squad-building-guide",
      title: "Football Draft guide: build a balanced XI from random offers",
      desc: "A step-by-step approach to Draft mode: choose a formation, use the captain pick well and fill every line without leaving weak spots.",
      readMin: 5, date: "2026-12-16", ctaPath: "draft",
      sections: [
        { h: "How Draft works", p: ["In Draft you choose a formation, pick a captain and then fill each position by choosing one card from a fan of five offers. Your finished XI plays a short knockout run; more wins mean bigger rewards."] },
        { h: "Step 1: pick a formation that suits the offers", p: ["A formation with more midfielders gives you more slots where a strong card can lift the whole team. Pick the shape you know best; you can read more about shapes in our guide to formations and chemistry."] },
        { h: "Step 2: fill the spine first", ul: ["Goalkeeper and central defenders protect you in every match.", "A strong central midfielder links defence and attack.", "Leave the wide positions for later, when you know how many good cards you still need."] },
        { h: "Step 3: avoid weak spots", p: ["One very low-rated player drags the team rating more than one very high-rated player lifts it. When a fan has no standout card, take the most balanced option instead of gambling on a bad fit."],
          h3: [{ h: "Use auto-fill carefully", p: ["Auto-fill is quick, but it picks at random. Use it for bench spots, and choose your starting XI by hand."] }] },
        { h: "Step 4: check chemistry before the first match", p: ["Players from the same club, nation or league link up and add chemistry. A small bonus can decide a close match, so look at the links on the pitch before you kick off."] },
      ],
    },
    {
      slug: "formations-and-chemistry",
      title: "Formations and chemistry explained for beginners",
      desc: "What the numbers like 4-3-3 and 4-4-2 mean, how chemistry links players and how to choose a shape that fits the cards you have.",
      readMin: 4, date: "2026-12-17", ctaPath: "sbc",
      sections: [
        { h: "Reading a formation", p: ["A formation lists players line by line from defence to attack, goalkeeper excluded. 4-3-3 means four defenders, three midfielders and three forwards. The same eleven players can behave very differently in another shape."] },
        { h: "Common shapes", h3: [
          { h: "4-3-3", p: ["Balanced, with width from two wingers. It needs a good central midfielder to keep it compact."] },
          { h: "4-4-2", p: ["Two banks of four and two strikers. Simple to understand and a good starting point for beginners."] },
          { h: "5-3-2", p: ["Extra cover at the back. Useful when your defenders are stronger than your forwards."] },
        ] },
        { h: "What chemistry is", p: ["Chemistry measures how well neighbouring players connect: sharing a club, a nation or a league strengthens the link. Z1 Football draws the links on the pitch, so a weak connection is easy to spot and fix with one swap."] },
        { h: "Choosing a shape for your cards", ul: ["Count your best players by position and choose the formation with matching slots.", "Do not force a star into a position he does not play.", "Test one change at a time, so you know what helped."] },
        { h: "Squad Challenges and chemistry", p: ["Squad Challenges ask you to hand in cards that meet requirements such as a minimum rating or a number of players from one nation. Knowing your links helps you pick which duplicates to spend."] },
      ],
    },
  ],
};
