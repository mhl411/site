// Blog articles, Spanish translation of blog.en.mjs. Slugs are shared by every language.
export default {
  index: {
    title: "Guías y consejos del simulador de fútbol — Blog de Z1 Football",
    desc: "Guías de Z1 Football: cómo funcionan las probabilidades de los sobres, cómo armar un equipo equilibrado en Draft y cómo encajan formaciones y química.",
    h1: "Blog de Z1 Football: guías del simulador",
    intro: "Guías breves y prácticas para el simulador Z1 Football: sobres, Draft, plantillas y tácticas.",
    readMore: "Leer la guía",
    min: "min de lectura",
    play: "Jugar a Z1 Football",
  },
  cta: { title: "Pruébalo en el simulador", text: "Ponlo en práctica en tu navegador: es gratis y usa monedas demo.", button: "Abrir el simulador", more: "Más guías" },
  articles: [
    {
      slug: "how-pack-odds-work",
      title: "Cómo funcionan las probabilidades de los sobres de cartas",
      desc: "Qué significan las probabilidades de obtención, por qué una carta rara puede necesitar muchos sobres y cómo leer la ventana de probabilidades en Z1 Football.",
      readMin: 4, date: "2026-12-15", ctaPath: "store",
      sections: [
        { h: "Qué es una probabilidad de obtención", p: ["Cada sobre tiene una tabla de probabilidades: por ejemplo, un 2 % para una carta de valoración máxima y un 60 % para una carta común. Cada carta que obtienes es un sorteo independiente de esa tabla. Los sobres anteriores no modifican el siguiente.", "Z1 Football muestra estos números en la ventana «Pack probabilities» antes de que abras nada, y las probabilidades mostradas son las que usa el juego."] },
        { h: "Por qué las cartas raras parecen impredecibles", p: ["Una probabilidad del 2 % equivale, de media, a unas 2 obtenciones por cada 100 sobres, no a «una de cada 50 sobres». Puedes abrir 100 sobres sin ninguna carta destacada y luego conseguir dos seguidas. Ambos resultados son normales en sorteos aleatorios."],
          h3: [{ h: "Valor esperado, no promesas", p: ["Piensa en las probabilidades como una media a lo largo de muchos sobres. Indican lo que cabe esperar a largo plazo, nunca lo que contendrá el siguiente sobre."] }] },
        { h: "Cómo comparar sobres", ul: ["Fíjate en la probabilidad de la valoración que te interesa, no solo en la valoración destacada.", "Compara el coste de un sobre con la proporción de cartas valiosas que contiene.", "Comprueba si el sobre garantiza una valoración o una rareza mínimas."] },
        { h: "Un hábito sencillo", p: ["Define un presupuesto de monedas antes de abrir sobres y para cuando lo alcances. En Z1 Football las monedas son moneda demo sin valor monetario, así que es un lugar seguro para aprender cómo se comportan las probabilidades."] },
      ],
    },
    {
      slug: "draft-squad-building-guide",
      title: "Guía de Draft: arma un XI equilibrado con ofertas aleatorias",
      desc: "Un método paso a paso para el modo Draft: elige una formación, aprovecha bien la elección de capitán y cubre todas las líneas sin dejar puntos débiles.",
      readMin: 5, date: "2026-12-16", ctaPath: "draft",
      sections: [
        { h: "Cómo funciona Draft", p: ["En Draft eliges una formación, escoges un capitán y después completas cada posición eligiendo una carta entre cinco ofertas. Tu XI final disputa una breve ronda eliminatoria; cuantas más victorias logres, mayores serán las recompensas."] },
        { h: "Paso 1: elige una formación que encaje con las ofertas", p: ["Una formación con más centrocampistas te da más posiciones en las que una carta fuerte puede mejorar a todo el equipo. Elige la que mejor conozcas; puedes leer más sobre las formaciones en nuestra guía de formaciones y química."] },
        { h: "Paso 2: completa primero la columna vertebral", ul: ["El portero y los centrales protegen en cada partido.", "Un buen mediocentro conecta defensa y ataque.", "Deja las posiciones de banda para más adelante, cuando sepas cuántas buenas cartas te siguen faltando."] },
        { h: "Paso 3: evita los puntos débiles", p: ["Un jugador con una valoración muy baja perjudica más la media del equipo de lo que una valoración muy alta la mejora. Cuando una oferta no tenga ninguna carta destacada, elige la opción más equilibrada en lugar de arriesgar con un mal encaje."],
          h3: [{ h: "Usa el autocompletado con cuidado", p: ["El autocompletado es rápido, pero elige al azar. Úsalo para los suplentes y escoge a mano el once titular."] }] },
        { h: "Paso 4: revisa la química antes del primer partido", p: ["Los jugadores del mismo club, nación o liga se conectan y suman química. Un pequeño bonus puede decidir un partido igualado, así que revisa los enlaces en el campo antes de empezar."] },
      ],
    },
    {
      slug: "formations-and-chemistry",
      title: "Formaciones y química explicadas para principiantes",
      desc: "Qué significan números como 4-3-3 y 4-4-2, cómo la química une a los jugadores y cómo elegir un esquema que encaje con las cartas que tienes.",
      readMin: 4, date: "2026-12-17", ctaPath: "sbc",
      sections: [
        { h: "Cómo leer una formación", p: ["Una formación indica los jugadores línea por línea, de defensa a ataque, sin contar al portero. 4-3-3 significa cuatro defensas, tres centrocampistas y tres delanteros. Los mismos once jugadores pueden comportarse de forma muy distinta en otro esquema."] },
        { h: "Formaciones habituales", h3: [
          { h: "4-3-3", p: ["Equilibrado, con amplitud gracias a dos extremos. Necesita un buen mediocentro que lo mantenga compacto."] },
          { h: "4-4-2", p: ["Dos líneas de cuatro y dos delanteros. Sencillo de entender y un buen punto de partida para principiantes."] },
          { h: "5-3-2", p: ["Cobertura adicional en defensa. Útil cuando tus defensas son mejores que tus delanteros."] },
        ] },
        { h: "Qué es la química", p: ["La química mide lo bien que conectan los jugadores vecinos: compartir club, nación o liga fortalece el enlace. Z1 Football dibuja los enlaces sobre el campo, así que una conexión débil es fácil de detectar y de corregir con un solo cambio."] },
        { h: "Elegir un esquema para tus cartas", ul: ["Cuenta tus mejores jugadores por posición y elige la formación con huecos que encajen.", "No obligues a un jugador estrella a ocupar una posición que no es la suya.", "Prueba un cambio cada vez, para saber qué ha funcionado."] },
        { h: "Squad Challenges y química", p: ["Los Squad Challenges te piden entregar cartas que cumplan requisitos, como una valoración mínima o un número de jugadores de una misma nación. Conocer tus enlaces te ayuda a decidir qué duplicados sacrificar."] },
      ],
    },
  ],
};
