import { useLang } from "../i18n.js";
import { FAQ, FAQ_TITLE } from "../faq.js";

// Visible FAQ shown above the footer on every tab; the FAQPage JSON-LD on the language home
// pages is built from the same list (src/faq.js). Excluded from the page translator on purpose:
// every language is written by hand.
export default function SiteFaq() {
  const { lang } = useLang();
  const items = FAQ[lang] || FAQ.en;
  return (
    <section data-no-i18n aria-labelledby="site-faq" className="mx-auto mt-section-sm max-w-content px-4 sm:mt-section sm:px-8">
      <h2 id="site-faq" className="font-display text-display-m uppercase text-fg-1">{FAQ_TITLE[lang] || FAQ_TITLE.en}</h2>
      <div className="mt-4 divide-y divide-line border-y border-line">
        {items.map(([q, a]) => (
          <details key={q} className="group py-3">
            <summary className="cursor-pointer list-none text-[16px] font-semibold text-fg-1 marker:hidden [&::-webkit-details-marker]:hidden">{q}</summary>
            <p className="mt-2 max-w-prose text-small text-fg-2">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
