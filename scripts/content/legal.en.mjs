// Legal pages, English source. Shape is shared by every legal.<lang>.mjs:
// { privacy|terms: { title, desc, h1, updated, sections: [{ h, p?: [..], ul?: [..] }] } }
export default {
  privacy: {
    title: "Privacy Policy — Z1 Football",
    desc: "What data Z1 Football collects, how cookies and Google Analytics are used only with your consent, and your rights under GDPR.",
    h1: "Privacy Policy",
    updated: "Last updated: 17 December 2026",
    sections: [
      { h: "Who we are", p: ["Z1 Football (fc-zone.com) is a free browser football game: card packs, Draft, Squad Challenges and arcade mini-games. This policy explains what personal data the site handles. Contact for any privacy question: support@fc-zone.com."] },
      { h: "What data we handle", ul: [
        "Account data: nickname, email address (or Telegram handle) and the codes used to verify your sign-in.",
        "Game data: your demo coin and point balances, club, squad, orders, progress and settings.",
        "Purchase requests: if you ask for a digital product (for example a training plan PDF), the email address you give us so we can deliver it. No payment card details are collected on the site.",
        "Support messages you send through the help chat or by email.",
        "Technical data: IP address, browser type and request logs processed by our hosting and backend providers to deliver the site and keep it secure.",
        "Usage statistics (page views, game events, advertising conversions) — only if you accept analytics and advertising cookies in the cookie banner.",
      ] },
      { h: "Why we use it and on what basis", ul: [
        "To run your account and the game, and to deliver what you requested — performance of a contract.",
        "To keep the site secure and prevent abuse — our legitimate interest.",
        "To measure how the site is used and the results of our advertising with Google Analytics and Google Ads — your consent, which you can refuse or withdraw at any time.",
      ] },
      { h: "Cookies and local storage", p: ["Strictly necessary storage keeps the site working: your language, sound and graphics settings, your sign-in session, your game progress and your cookie choice. It does not need consent."],
        ul: [
          "Analytics (Google Analytics 4): off by default. Only after you choose “Accept all” does it store cookies and measure visits.",
          "Advertising (Google Ads): off by default. Only after you choose “Accept all” can it measure ad conversions and personalise ads.",
          "We use Google Consent Mode v2: until you agree, all Google storage and data-sharing signals (ad_storage, analytics_storage, ad_user_data, ad_personalization) stay denied.",
        ] },
      { h: "Changing your cookie choice", p: ["Use “Cookie settings” in the footer of any page to accept or refuse analytics and advertising again. Your choice is stored in your browser (localStorage) and can be changed at any time."] },
      { h: "Who receives data", ul: [
        "Supabase — database and sign-in for accounts, wallets, orders and club data.",
        "Resend — sending verification and order emails.",
        "GitHub Pages and a CDN — hosting the website files.",
        "TheSportsDB — player names and photos are loaded from its servers, which therefore see your IP address.",
        "Google (Analytics, Ads) — only with your consent.",
      ], p: ["We do not sell your personal data. Some providers may process data outside the European Economic Area; where they do, they rely on safeguards such as the EU Standard Contractual Clauses."] },
      { h: "How long we keep it", p: ["Account and game data is kept while your account exists. Purchase requests and support messages are kept for as long as needed to handle them and meet legal obligations. Analytics data is kept by Google for the retention period configured in our analytics account (default: 14 months at most)."] },
      { h: "Your rights", p: ["If the GDPR applies to you, you have the right to access your data, correct it, delete it, restrict or object to its processing, receive it in a portable format, and withdraw consent at any time. Email support@fc-zone.com to use these rights; we reply within one month. You may also complain to your local data protection authority."] },
      { h: "Children", p: ["The site is not directed to children under 16. If you believe a child has given us personal data, contact us and we will delete it."] },
      { h: "Changes", p: ["We may update this policy; the date above shows the latest version. See also our Terms of Service and Refund Policy."] },
    ],
  },
  terms: {
    title: "Terms of Service — Z1 Football",
    desc: "Rules for using the Z1 Football browser simulator: demo currency, no guarantee of real sports results, intellectual property and acceptable use.",
    h1: "Terms of Service",
    updated: "Last updated: 17 December 2026",
    sections: [
      { h: "Acceptance", p: ["By using Z1 Football (fc-zone.com) you agree to these terms. If you do not agree, please do not use the site."] },
      { h: "What the site is", p: ["Z1 Football is a football simulator you play in your browser: card packs, Draft, Squad Challenges, arcade mini-games and a club hub. It is provided for entertainment. Matches and results inside the game are simulated."] },
      { h: "Demo currency", p: ["Coins, points, tokens and cards in the game are demo items. They have no cash value, cannot be bought with or exchanged for real money, and cannot be withdrawn or transferred outside the site. Drop probabilities are shown in the game before you open a pack."] },
      { h: "No guarantee of real outcomes", p: ["The simulator, its ratings, win chances and results are for fun only. They are Z1's own and do not predict, and must not be used to predict, the result of any real sporting event. The site gives no betting, gambling or investment advice."] },
      { h: "Accounts", p: ["An account is free. Keep your sign-in details safe; you are responsible for activity under your account. We may suspend accounts that break these terms."] },
      { h: "Acceptable use", ul: [
        "Do not use bots, scripts or exploits to gain an unfair advantage or disrupt the site.",
        "Do not try to access other people's accounts or data, or the admin area.",
        "Do not copy, resell or reverse engineer the site, except where the law allows it.",
      ] },
      { h: "Digital products", p: ["Some guides are free. Paid digital products (training plan PDFs, the Premium Guide Pack, a match recording breakdown, Tactics Board Pro) are requested through the site with your email address; prices and the delivery of each product are shown before you request it. See the Refund Policy for refunds."] },
      { h: "Intellectual property", p: ["The site's design, code, texts, ratings and artwork belong to Z1 or its licensors. Player names, photos and club badges come from TheSportsDB and belong to their owners; Z1 is independent and is not affiliated with, or endorsed by, any football league, club, player or game publisher."] },
      { h: "Availability and liability", p: ["The site is provided “as is”. We may change, pause or remove features at any time. To the extent the law allows, we are not liable for indirect losses or for loss of demo items. Nothing in these terms limits rights you have as a consumer by law."] },
      { h: "Changes and contact", p: ["We may update these terms; the date above shows the latest version, and continued use means you accept it. Questions: support@fc-zone.com. See also the Privacy Policy and Refund Policy."] },
    ],
  },
};
