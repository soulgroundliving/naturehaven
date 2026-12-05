import React, { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  PawPrint,
  Dog,
  Cat,
  ClipboardCheck,
  ChevronDown,
  Boxes,
  BedDouble,
  Armchair,
  RectangleVertical,
  Snowflake,
  Refrigerator,
  ShowerHead,
  Blinds,
  Wind,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import AiRenderBadge from '@/components/AiRenderBadge';
import { BOOKING_FEE, PRICE_FROM, PRICE_TO } from '@/data/propertyFacts';
import { TR } from '@/lib/translations';

gsap.registerPlugin(ScrollTrigger);

// One icon per In-Room Essential, index-aligned with TR.residences.essentials
// (built-ins · mattress · desk/wardrobe · mirror · AC · fridge · water heater ·
// UV-blocking curtains · ventilation). Colour follows the time-of-day theme.
const ESSENTIAL_ICONS = [
  Boxes,
  BedDouble,
  Armchair,
  RectangleVertical,
  Snowflake,
  Refrigerator,
  ShowerHead,
  Blinds,
  Wind,
];

// The room facts, pricing and specs — shared verbatim between the homepage
// Residences section (ResidencesSection.tsx, scroll-animated) and the
// standalone /residence page (ResidencePage.tsx, page-load animated). One
// content source so the numbers and copy can't drift between the two.
// Price, lease terms and pet fee stay visible without repeating them in a summary card.
interface ResidenceDetailsProps {
  showInteriorImage?: boolean;
  /** Homepage lives under an H2 section; standalone lives directly under H1. */
  headingLevel?: 2 | 3;
}
const ResidenceDetails: React.FC<ResidenceDetailsProps> = ({ showInteriorImage = true, headingLevel = 3 }) => {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const rootRef = useRef<HTMLDivElement>(null);
  const sqmRef    = useRef<HTMLSpanElement>(null);
  const unitsRef  = useRef<HTMLSpanElement>(null);
  const floorsRef = useRef<HTMLSpanElement>(null);
  const { lang } = useLanguage();
  const r = TR.residences;
  const suitableFor = r.suitableFor[lang];
  const essentials = r.essentials[lang];
  const pw = r.petsWelcome;
  const petGroups = pw.groups[lang];
  const PET_GROUP_ICONS = [Dog, Cat, ClipboardCheck];

  useGSAP(
    () => {
      if (!rootRef.current) return;
      if (window.matchMedia('(max-width: 767px)').matches) return;

      const cards = rootRef.current.querySelectorAll('.res-card');
      gsap.from(cards, {
        y: 30,
        opacity: 0,
        duration: 0.7,
        stagger: 0.15,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: cards[0] as Element,
          start: 'top 80%',
          toggleActions: 'play none none reverse',
        },
      });

      const essentialsCard = rootRef.current.querySelector('.essentials-card');
      gsap.from(essentialsCard, {
        y: 25,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: essentialsCard as Element,
          start: 'top 80%',
          toggleActions: 'play none none reverse',
        },
      });

      if (sqmRef.current) {
        const el = sqmRef.current;
        const obj = { val: 21 };
        gsap.to(obj, {
          val: 25.2,
          duration: 1.6,
          ease: 'power2.out',
          onUpdate() { el.textContent = obj.val.toFixed(1); },
          scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
        });
      }
      if (unitsRef.current) {
        const el = unitsRef.current;
        const obj = { val: 0 };
        gsap.to(obj, {
          val: 20,
          duration: 1.2,
          ease: 'power2.out',
          onUpdate() { el.textContent = String(Math.round(obj.val)); },
          scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
        });
      }
      if (floorsRef.current) {
        const el = floorsRef.current;
        const obj = { val: 0 };
        gsap.to(obj, {
          val: 4,
          duration: 0.9,
          ease: 'power2.out',
          onUpdate() { el.textContent = String(Math.round(obj.val)); },
          scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
        });
      }
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef}>
      <div className="container-main">
        {/* Pricing — by floor, every unit pet-friendly */}
        <div className="mb-10 md:mb-16 lg:mb-20">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <p className="font-sans text-[11px] sec-text-60 uppercase tracking-[0.18em]">{r.pricingLabel[lang]}</p>
            <p className="font-sans text-[11px] sec-text-55 uppercase tracking-[0.14em]">{r.pricingNote[lang]}</p>
          </div>

          {/* Pet-friendly banner — every floor */}
          <div className="flex items-center gap-3 mb-5 rounded-xl border border-sage-green/30 bg-sage-green/5 px-5 py-3.5">
            <PawPrint size={18} className="text-sage-green flex-shrink-0" />
            <p className="font-sans text-sm font-light leading-snug">
              <span className="font-medium text-sage-green">{r.petsEverywhere[lang]}</span>
              <span className="hidden md:inline sec-text-70"> — {r.petsEverywhereSub[lang]}</span>
              <span className="sec-text-70" data-pet-fee> · {r.petFeeNote[lang]}</span>
            </p>
          </div>

          {/* Floor pricing ladder — public per owner directive 2026-09-11: base
              rent must be crawlable text on the page, not gated behind LINE.
              (Supersedes the 2026-07-12 "shared 1:1 via LINE" posture.) No
              button here (one-CTA rule, owner 2026-07-12): the floating LINE
              pill is always on screen. */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
            <div className="rounded-xl sec-border border card-surface backdrop-blur-sm p-6 md:p-7">
              <p className="font-sans text-[11px] sec-text-60 uppercase tracking-[0.16em] mb-2">{r.floorTierUpper[lang]}</p>
              <p className="font-serif text-3xl md:text-4xl sec-text leading-none mb-2">
                {PRICE_FROM.toLocaleString('en-US')}
                <span className="font-sans text-sm sec-text-60"> {lang === 'th' ? 'บาท/เดือน' : 'THB/mo'}</span>
              </p>
              <p className="font-sans text-sm font-light sec-text-70">{r.floorTierUpperNote[lang]}</p>
            </div>
            <div className="rounded-xl sec-border border card-surface backdrop-blur-sm p-6 md:p-7">
              <p className="font-sans text-[11px] sec-text-60 uppercase tracking-[0.16em] mb-2">{r.floorTierLower[lang]}</p>
              <p className="font-serif text-3xl md:text-4xl sec-text leading-none mb-2">
                {PRICE_TO.toLocaleString('en-US')}
                <span className="font-sans text-sm sec-text-60"> {lang === 'th' ? 'บาท/เดือน' : 'THB/mo'}</span>
              </p>
              <p className="font-sans text-sm font-light sec-text-70">{r.floorTierLowerNote[lang]}</p>
            </div>
          </div>

          <div className="pt-2 md:pt-4">
            <p className="font-sans text-[16px] font-light leading-relaxed sec-text-80 max-w-[640px]">
              {r.privateBody[lang]}
            </p>
          </div>
        </div>

        {/* Three Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 items-start gap-6 mb-10 md:mb-16 lg:mb-20">
          {/* Space & Layout */}
          <div className="res-card card-surface backdrop-blur-sm rounded-xl p-6 md:p-12">
            <Heading className="font-serif text-2xl md:text-[32px] sec-text mb-4">
              {r.spaceTitle[lang]}
            </Heading>
            <div className="flex items-baseline gap-2 mb-2">
              <span ref={sqmRef} className="font-serif text-6xl md:text-7xl lg:text-[80px] sec-text leading-none">
                25.2
              </span>
              <span className="font-sans text-base sec-text-60">{r.sqm[lang]}</span>
            </div>
            <div className="w-full h-px my-4" style={{ background: 'var(--sec-border)' }} />
            <p className="font-sans text-base font-light sec-text mb-1">{r.bedroom[lang]}</p>
            <p className="font-sans text-base font-light sec-text mb-5">{r.kitchen[lang]}</p>
            <div className="flex items-center gap-2">
              <span className="inline-block bg-subtle-taupe/20 sec-text text-[11px] font-sans px-2.5 py-1 rounded-full">
                <span ref={unitsRef}>20</span> {r.unitsTotal[lang]}
              </span>
              <span className="inline-block bg-subtle-taupe/20 sec-text text-[11px] font-sans px-2.5 py-1 rounded-full">
                <span ref={floorsRef}>4</span> {r.floors[lang]}
              </span>
            </div>
          </div>

          {/* Terms */}
          <div className="res-card card-surface backdrop-blur-sm rounded-xl p-6 md:p-12">
            <Heading className="font-serif text-2xl md:text-[32px] sec-text mb-8">
              {r.termsTitle[lang]}
            </Heading>
            <ul className="flex flex-col gap-5">
              <li className="flex flex-col gap-1">
                <span className="font-sans text-[11px] sec-text-60 uppercase tracking-[0.18em]">{r.contractLabel[lang]}</span>
                <span className="font-sans text-base font-light sec-text">{r.contractValue[lang]}</span>
              </li>
              <li className="flex flex-col gap-1">
                <span className="font-sans text-[11px] sec-text-60 uppercase tracking-[0.18em]">{r.moveinLabel[lang]}</span>
                <span className="font-sans text-base font-light sec-text">{r.moveinValue[lang]}</span>
                <span className="font-sans text-sm sec-text-70">{lang === 'th' ? `เงินจอง ${BOOKING_FEE} บาท หักจากค่าเช่าเดือนแรก` : `${BOOKING_FEE} THB booking fee credited to the first month’s rent`}</span>
              </li>
              <li className="flex flex-col gap-1">
                <span className="font-sans text-[11px] sec-text-60 uppercase tracking-[0.18em]">{r.availableLabel[lang]}</span>
                <span className="font-sans text-base font-light sec-text">{r.availableValue[lang]}</span>
              </li>
              <li className="flex flex-col gap-1">
                <span className="font-sans text-[11px] sec-text-60 uppercase tracking-[0.18em]">{r.utilitiesLabel[lang]}</span>
                <span className="font-sans text-base font-light sec-text">{r.utilitiesValue[lang]}</span>
              </li>
              <li className="flex flex-col gap-1">
                <span className="font-sans text-[11px] sec-text-60 uppercase tracking-[0.18em]">{r.parkingLabel[lang]}</span>
                <span className="font-sans text-base font-light sec-text">{r.parkingValue[lang]}</span>
              </li>
            </ul>
            <div className="w-full h-px mt-8 mb-5" style={{ background: 'var(--sec-border)' }} />
            <p className="font-sans text-sm italic text-sage-green leading-relaxed">
              {r.allinclusive[lang]}
            </p>
          </div>
          {/* Suitable For */}
          <details className="res-card card-surface backdrop-blur-sm rounded-xl p-6 md:p-12 group" onToggle={() => ScrollTrigger.refresh()}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-serif text-2xl md:text-[32px] sec-text [&::-webkit-details-marker]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-green">
              {r.suitableForTitle[lang]}
              <ChevronDown size={20} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <ul className="mt-6 flex flex-wrap gap-2 md:block md:space-y-3">
              {suitableFor.map((item) => (
                <li key={item} className="flex items-center gap-3 rounded-full border sec-border px-3 py-1.5 md:rounded-none md:border-0 md:p-0">
                  <span className="hidden md:block w-1.5 h-1.5 rounded-full bg-sage-green flex-shrink-0" />
                  <span className="font-sans text-base font-light sec-text">{item}</span>
                </li>
              ))}
            </ul>
          </details>

        </div>

        {/* Pets we welcome — the size test in one glance, then what it feels
            like at home. The 15 kg figure is a weight rule (adult, by breed
            standard), never a breed list. Copy: TR.residences.petsWelcome. */}
        <section
          aria-labelledby="pets-welcome-heading"
          className="pets-welcome res-card card-surface backdrop-blur-sm rounded-xl mb-10 md:mb-16 lg:mb-20 overflow-hidden"
        >
          <div>
            <div className="p-6 md:p-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div>
                <p className="font-sans text-[11px] sec-text-60 uppercase tracking-[0.18em] mb-4">{pw.label[lang]}</p>
                <Heading id="pets-welcome-heading" className="font-serif text-2xl md:text-[32px] sec-text leading-[1.2]">
                  {pw.title[lang]}
                </Heading>
                <p className="mt-3 font-sans text-base font-light leading-relaxed sec-text-80">{pw.species[lang]}</p>
              </div>
              <p className="flex shrink-0 items-end gap-3 md:max-w-xs" data-pet-weight>
                <span className="font-serif text-[64px] md:text-[88px] leading-[0.8] text-sage-green tabular-nums">{pw.weightNum[lang]}</span>
                <span className="pb-1 font-sans text-sm font-light sec-text-70 leading-snug">
                  <span className="block font-serif text-2xl sec-text">{pw.weightUnit[lang]}</span>
                  {pw.weightCaption[lang]}
                </span>
              </p>
            </div>
            <details className="group px-6 py-4 md:px-10 md:py-5 border-t sec-border" onToggle={() => ScrollTrigger.refresh()}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-sans text-base sec-text [&::-webkit-details-marker]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-green">
                {pw.detailsLabel[lang]}
                <ChevronDown size={20} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-6 font-sans text-base font-light leading-relaxed sec-text-80 mb-8">{pw.lead[lang]}</p>
              <ul className="flex flex-col gap-6">
                {petGroups.map((g, i) => {
                  const Icon = PET_GROUP_ICONS[i] ?? PawPrint;
                  return (
                    <li key={g.title} className="flex items-start gap-4">
                      <Icon size={22} strokeWidth={1.5} className="text-sage-green flex-shrink-0 mt-[3px]" />
                      <div>
                        <p className="font-sans text-[11px] sec-text-60 uppercase tracking-[0.16em] mb-1">{g.title}</p>
                        <p className="font-sans text-base font-light leading-relaxed sec-text">{g.body}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </details>
          </div>
        </section>

        {/* One render mid-section — breaks the longest text-only stretch on
            mobile (viewport audit 2026-07-12: 3.8 screen-heights with no image
            from the top of this section to the Journal thumbnails).
            room-view-out shows the desk / pantry / built-ins the specs above
            describe. object-contain on card-surface per the never-crop rule. */}
        {showInteriorImage && <div className="relative mb-10 md:mb-16 h-64 md:h-96 overflow-hidden rounded-2xl card-surface">
          <img
            src="/assets/room-view-out.jpg"
            alt={lang === 'th' ? 'มุมมองภายในห้อง — โต๊ะทำงานยาว ตู้เก็บของอเนกประสงค์ และเฟอร์นิเจอร์บิลต์อิน' : 'Room interior — long desk, multi-purpose storage cabinet and built-in furniture'}
            loading="lazy"
            className="h-full w-full object-contain"
          />
          <AiRenderBadge className="absolute bottom-2.5 right-2.5" />
        </div>}

        {/* In-Room Essentials */}
        <details className="essentials-card group card-surface backdrop-blur-sm rounded-xl p-6 md:p-10" onToggle={() => ScrollTrigger.refresh()}>
          <summary className="min-h-11 cursor-pointer list-none [&::-webkit-details-marker]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-green">
            <Heading className="flex min-h-11 items-center justify-between gap-4 font-serif text-2xl md:text-[32px] sec-text">
              {r.essentialsTitle[lang]}
              <ChevronDown size={20} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180" />
            </Heading>
          </summary>
          <p className="mt-6 font-sans text-base italic sec-text-70 mb-6 md:mb-8">
            {r.essentialsSub[lang]}
          </p>
          {/* 2-col from the smallest screens (audit: 9 single-file rows made
              this the tail of the text desert) — halves the scroll, loses
              nothing. */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-4 sm:gap-x-8 sm:gap-y-5">
            {essentials.map((item, i) => {
              const Icon = ESSENTIAL_ICONS[i] ?? Boxes;
              return (
                <div key={item} className="ess-item flex items-start gap-2.5 sm:gap-3">
                  <Icon className="sec-text-70 flex-shrink-0 mt-[2px]" size={20} strokeWidth={1.5} />
                  <span className="font-sans text-[14px] sm:text-base font-light leading-snug sec-text">{item}</span>
                </div>
              );
            })}
          </div>
        </details>
      </div>
    </div>
  );
};

export default ResidenceDetails;
