import { useEffect, useState } from 'react';
import { LineIcon } from '@/components/icons';
import { PROPERTY } from '@/data/propertyFacts';
import { useLanguage } from '@/contexts/LanguageContext';

// Keep one floating LINE pill on every breakpoint. The owner-approved Meet
// Green section has its own contextual LINE action; yield while it is visible.
export default function FloatingLineChat() {
  const { lang } = useLanguage();
  const [smartVisible, setSmartVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    let current: Element | null = null;
    const observer = new IntersectionObserver(entries => {
      const entry = entries.find(item => item.target === current);
      if (entry) setSmartVisible(entry.isIntersecting && entry.intersectionRatio >= 0.15);
    }, { threshold: [0, 0.15] });
    const attach = () => {
      const next = document.getElementById('smart-living');
      if (next === current) return;
      if (current) observer.unobserve(current);
      current = next;
      if (current) observer.observe(current); else setSmartVisible(false);
    };
    const mutations = new MutationObserver(attach);
    mutations.observe(document.body, { childList: true, subtree: true }); attach();
    return () => { observer.disconnect(); mutations.disconnect(); };
  }, []);
  const hide = smartVisible && !focused;
  return (
    <a
      href={PROPERTY.lineUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={lang === 'th' ? 'คุยกับเราทาง LINE' : 'LINE · Ask us anything'}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      aria-hidden={hide || undefined} tabIndex={hide ? -1 : undefined}
      className="inline-flex fixed right-4 md:right-6 z-[60] min-h-12 items-center gap-2.5 bg-[var(--cta-bg,#3D5A4C)] hover:bg-[var(--cta-bg-hover,#4a6e5d)] text-pure-white px-5 py-3.5 rounded-full font-sans text-sm font-medium transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-green"
      style={{
        bottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)', visibility: hide ? 'hidden' : 'visible',
        boxShadow:
          '0 12px 32px -8px rgba(31,27,22,0.28), 0 4px 12px rgba(31,27,22,0.12)',
      }}
    >
      <LineIcon size={18} />
      <span>{lang === 'th' ? 'คุยกับเราทาง LINE' : 'LINE · Ask us anything'}</span>
      <span
        aria-hidden="true"
        className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-pure-white"
      >
        <span className="absolute inset-0 rounded-full bg-pure-white/60 animate-ping" />
      </span>
    </a>
  );
}
