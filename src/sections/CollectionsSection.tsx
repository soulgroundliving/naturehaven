import React from 'react';
import { Link } from 'react-router-dom';
import { titleFont } from '@/components/JournalCard';
import AiRenderBadge from '@/components/AiRenderBadge';
import { COLLECTIONS } from '@/data/collections';
import { useLanguage } from '@/contexts/LanguageContext';
import { TR } from '@/lib/translations';

const MOBILE_COLLECTION_HEROES = new Set([
  '/assets/corridor-approach.jpg', '/assets/room-view-out.jpg',
  '/assets/balcony-view.jpg', '/assets/bathroom-functional.jpg', '/assets/room-view-in.jpg',
]);

// Independent native disclosures: revealing a chapter never removes height
// above its clicked heading. Each existing image appears once, in its summary.
const CollectionsSection: React.FC = () => {
  const { lang } = useLanguage();
  const lb = TR.lookbook;
  return (
    <section id="collections" className="frosted-section backdrop-blur-xl section-padding">
      <div className="container-main">
        {/* Header */}
        <div className="mb-8 md:mb-12 max-w-[700px]">
          <p className="section-label sec-text-60 mb-4">{lb.sectionLabel[lang]}</p>
          <h2 className="headline-lg sec-text">
            {lb.sectionHeadline[lang].split('\n').map((line, i, arr) => (
              <React.Fragment key={i}>{line}{i < arr.length - 1 && <br />}</React.Fragment>
            ))}
          </h2>
          <p className="mt-5 font-sans text-[15px] md:text-base font-light leading-relaxed sec-text-70 max-w-[520px]">
            {lb.intro[lang]}
          </p>
        </div>


        <div className="grid items-start gap-4 md:grid-cols-2 md:gap-6">
          {COLLECTIONS.map((collection) => (
            <details key={collection.slug} className="group rounded-2xl border sec-border card-surface">
              <summary className="min-h-11 cursor-pointer list-none rounded-2xl p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-green [&::-webkit-details-marker]:hidden md:p-5">
                <h3 className="flex items-center gap-4 md:gap-6">
                  <span className="relative block h-40 w-32 flex-none overflow-hidden rounded-xl bg-pure-white/10 md:h-48 md:w-40">
                    <picture>
                      {MOBILE_COLLECTION_HEROES.has(collection.hero) && <source media="(max-width: 767px)" type="image/webp" srcSet={collection.hero.replace(/\.jpg$/, '-mobile.webp')} />}
                      <img src={collection.hero} alt={collection.heroAlt[lang]} loading="lazy" fetchPriority="low" className="h-full w-full object-contain" />
                    </picture>
                    <AiRenderBadge className="absolute bottom-1 left-1 max-w-[calc(100%-8px)] !tracking-normal" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-serif text-xl font-light tabular-nums sec-text-60">{collection.index}</span>
                    <span className={titleFont(lang) + ' mt-2 block text-lg leading-snug sec-text md:text-2xl'}>{collection.title[lang]}</span>
                    <span className="mt-4 flex min-h-11 items-center gap-2 font-sans text-xs font-normal sec-text-70">
                      {lb.previewDetails[lang]}
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-4 flex-none transition-transform group-open:rotate-180 motion-reduce:transition-none"><path d="m6 9 6 6 6-6" /></svg>
                    </span>
                  </span>
                </h3>
              </summary>
              <div className="border-t sec-border px-5 pb-5 pt-4 md:px-6 md:pb-6">
                <p className="font-sans text-[15px] font-light leading-relaxed sec-text-80">{collection.essence[lang]}</p>
                <ul className="mt-4 space-y-2 border-l sec-border pl-4">
                  {collection.details.slice(0, 3).map(detail => <li key={detail.label} className="font-sans text-sm leading-relaxed sec-text-70">{detail.title[lang]}</li>)}
                </ul>
                <Link to={'/collections/' + collection.slug} className="mt-4 inline-flex min-h-11 items-center gap-3 font-sans text-sm sec-text underline decoration-sage-green/50 underline-offset-4 hover:text-sage-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-green">
                  {lb.openCollection[lang]} <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};
export default CollectionsSection;
