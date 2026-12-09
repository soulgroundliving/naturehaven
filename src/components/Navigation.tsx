import type Lenis from 'lenis';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Menu, Close } from './icons';
import type { TimePalette } from '@/lib/timeOfDay';
import { useLanguage } from '@/contexts/LanguageContext';
import { TR } from '@/lib/translations';
import { PROPERTY } from '@/data/propertyFacts';
import { scrollToTarget, stopScroll } from '@/lib/scrollTo';
import { startAnchorRequest } from '@/lib/pendingAnchor';

gsap.registerPlugin(ScrollTrigger);

// contact section now has a fixed white background -- only footer is truly dark
const darkSections = ['footer'];

// Fixed cream, not var(--text-on-bg) -- the nav sits on the same permanently
// dark-scrimmed hero photo as the headline (see HeroSection.tsx's HERO_TEXT),
// so palette-adaptive color is wrong here too: on light slots it resolves to
// dark text, invisible against the scrim. See feedback_naturehaven_hero_text_colors.
const NAV_HERO_TEXT = '#F5F1EA';
const NAV_HERO_TEXT_MUTED = 'rgba(245,241,234,0.65)';

interface NavigationProps {
  lenisRef: React.RefObject<Lenis | null>;
  activeSection: string;
  palette: TimePalette;
}

const Navigation: React.FC<NavigationProps> = ({ lenisRef, activeSection, palette }) => {
  const { lang, toggle } = useLanguage();
  const isLightSlot = palette.slot === 'day' || palette.slot === 'morning';
  const menuBg = isLightSlot ? '#F5F3EF' : '#0E0E0E';
  const menuText = isLightSlot ? '#2B2B2B' : '#F5F1EA';
  const menuClose = isLightSlot ? '#2B2B2B' : '#F5F1EA';
  const navRef = useRef<HTMLElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileCloseRef = useRef<HTMLButtonElement>(null);
  const [isPastHero, setIsPastHero] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pendingAnchor = useRef<(() => void) | null>(null);
  const [anchorNotice, setAnchorNotice] = useState<{ href: string; status: 'waiting' | 'unavailable' } | null>(null);
  useEffect(() => () => pendingAnchor.current?.(), []);

  const isOnDarkSection = darkSections.some((id) => activeSection.includes(id));
  const isDark = isOnDarkSection && isPastHero;

  const navLabels = TR.nav.links[lang];
  // "Residences" points at the standalone /residence page, not the homepage
  // anchor (owner decision — /residence is now the one official destination
  // for "see the room" intent, from anywhere). Every other item stays an
  // in-page scroll anchor; both render branches below key off href shape
  // (leading '#' vs a real path), not the item's position in this array.
  const navLinks = [
    { label: navLabels[0], href: '#about' },
    { label: navLabels[1], href: '#collections' },
    { label: navLabels[2], href: '/residence' },
    { label: navLabels[3], href: '#amenities' },
    { label: navLabels[4], href: '#journal' },
    { label: navLabels[5], href: '#location' },
    { label: navLabels[6], href: '#contact' },
  ];

  // Second menu group (Sansiri-style density): standalone destinations.
  // /journal and /links are deliberate full-page navigations, so plain
  // anchors — every row leaves the homepage, hence the ↗ on all of them.
  const secondaryLinks = [
    { label: TR.links.journal[lang], href: '/journal' },
    { label: TR.footer.allChannels[lang], href: '/links' },
    { label: TR.links.maps[lang], href: PROPERTY.mapsUrl, external: true },
    { label: TR.links.line[lang], href: PROPERTY.lineUrl, external: true },
  ];

  useEffect(() => {
    // Header stays pinned through the whole scroll (Sansiri-style, owner call
    // 2026-07-12) — no hide-on-scroll; only the background flips past the hero.
    const handleScroll = () => {
      setIsPastHero(window.scrollY > window.innerHeight * 0.8);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    const trigger = mobileTriggerRef.current;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    const focusFrame = window.requestAnimationFrame(() => mobileCloseRef.current?.focus());
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      window.cancelAnimationFrame(focusFrame);
      window.requestAnimationFrame(() => trigger?.focus());
    };
  }, [mobileOpen]);

  const scrollTo = (href: string, activatedAt: number) => {
    pendingAnchor.current?.();
    setMobileOpen(false);
    pendingAnchor.current = startAnchorRequest({
      readDestination: () => {
        const target = document.querySelector(href);
        if (!target) return null;
        const limit = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        return Math.min(limit, Math.max(0, target.getBoundingClientRect().top + window.scrollY - 80));
      },
      readPosition: () => window.scrollY,
      scroll: destination => scrollToTarget(destination, lenisRef.current),
      cancelScroll: () => stopScroll(lenisRef.current),
      observe: changed => {
        const mutations = new MutationObserver(changed);
        mutations.observe(document.body, { childList: true, subtree: true });
        const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(changed) : null;
        resize?.observe(document.body);
        return () => { mutations.disconnect(); resize?.disconnect(); };
      },
      onIntent: cancel => {
        const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
        // An Enter-generated click can run before its keydown reaches Window.
        // Do not let that same activating event cancel the request it started.
        const stop = (event: Event) => { if (event.timeStamp > activatedAt) cancel(); };
        // Release the owned tween before Lenis handles this first user gesture.
        events.forEach(type => window.addEventListener(type, stop, { passive: true, capture: true }));
        return () => events.forEach(type => window.removeEventListener(type, stop, true));
      },
      frame: callback => {
        const id = window.requestAnimationFrame(callback);
        return () => window.cancelAnimationFrame(id);
      },
      deadline: callback => {
        const id = window.setTimeout(callback, 4000);
        return () => window.clearTimeout(id);
      },
      status: status => setAnchorNotice(status === 'waiting' || status === 'unavailable' ? { href, status } : null),
    });
  };

  return (
    <>
      <nav
        ref={navRef}
        aria-label={lang === 'th' ? 'เมนูหลัก' : 'Main navigation'}
        className={`fixed top-0 left-0 right-0 z-[100] transition-all duration-500 ${
          isPastHero
            ? 'bg-white/85 backdrop-blur-xl shadow-sm'
            : 'bg-transparent nav-on-hero'
        }`}
      >
        <div className="container-main flex items-center justify-between h-14 md:h-16">
          <a
            href="#"
            aria-label="Nature Haven — back to top"
            onClick={(e) => {
              e.preventDefault();
              scrollToTarget(0, lenisRef.current);
            }}
            className={`font-serif text-lg transition-colors duration-500 ${
              isPastHero ? (isDark ? 'text-pure-white' : 'text-dark-charcoal') : ''
            }`}
            style={!isPastHero ? { color: NAV_HERO_TEXT } : undefined}
          >
            Nature Haven
          </a>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-8">
            {navLinks.map((link) => {
              const isAnchor = link.href.startsWith('#');
              const isActive = isAnchor && activeSection === link.href.slice(1);
              const linkClassName = `relative font-sans text-[13px] uppercase tracking-[0.05em] transition-colors duration-300 group ${
                isPastHero ? (isDark ? 'text-pure-white' : 'text-dark-charcoal') : ''
              }`;
              const linkStyle = !isPastHero ? { color: NAV_HERO_TEXT } : undefined;
              const label = (
                <span className="relative">
                  {link.label}
                  <span
                    className={`absolute -bottom-1 left-0 h-px bg-current transition-all duration-500 ease-out ${
                      isActive ? 'w-full' : 'w-0 group-hover:w-full'
                    }`}
                  />
                </span>
              );
              if (!isAnchor) {
                return (
                  <Link key={link.href} to={link.href} className={linkClassName} style={linkStyle}>
                    {label}
                  </Link>
                );
              }
              return (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={(e) => { e.preventDefault(); scrollTo(link.href, e.timeStamp); }}
                  className={linkClassName}
                  style={linkStyle}
                >
                  {label}
                  {isActive && (
                    <span className="absolute -top-2 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-sage-green" />
                  )}
                </a>
              );
            })}

            {/* Language toggle -- desktop */}
            <button
              onClick={toggle}
              className={`flex items-center gap-1 font-sans text-[10px] uppercase tracking-[0.1em] transition-colors duration-300 ${
                isPastHero
                  ? isDark
                    ? 'text-pure-white/70 hover:text-pure-white'
                    : 'text-dark-charcoal/60 hover:text-dark-charcoal'
                  : ''
              }`}
              style={!isPastHero ? { color: NAV_HERO_TEXT_MUTED } : undefined}
              aria-label={lang === 'th' ? 'EN · TH — เปลี่ยนภาษา' : 'EN · TH — Switch language'}
              data-language-toggle
            >
              <span style={{ opacity: lang === 'en' ? 1 : 0.4 }}>EN</span>
              <span className="mx-0.5 opacity-30">·</span>
              <span style={{ opacity: lang === 'th' ? 1 : 0.4 }}>TH</span>
            </button>
          </div>

          {/* Mobile Hamburger */}
          <button
            ref={mobileTriggerRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={lang === 'th' ? 'เปิดเมนู' : 'Open menu'}
            className={`lg:hidden min-h-12 min-w-12 p-3 transition-colors duration-500 ${
              isPastHero ? (isDark ? 'text-pure-white' : 'text-dark-charcoal') : ''
            }`}
            style={!isPastHero ? { color: NAV_HERO_TEXT } : undefined}
          >
            <Menu size={24} />
          </button>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label={lang === 'th' ? 'เมนูเว็บไซต์' : 'Website menu'}
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-[200] transition-all duration-500 lg:hidden ${
          mobileOpen ? 'opacity-100 visible pointer-events-auto' : 'opacity-0 invisible pointer-events-none'
        }`}
        style={{ backgroundColor: menuBg }}
      >
        <div className="flex flex-col h-full p-8 overflow-y-auto">
          <div className="flex justify-end">
            <button ref={mobileCloseRef} type="button" onClick={() => setMobileOpen(false)} className="min-h-12 min-w-12 p-2" style={{ color: menuClose }} aria-label={lang === 'th' ? 'ปิดเมนู' : 'Close menu'}>
              <Close size={28} />
            </button>
          </div>

          {/* Editorial two-group menu (Sansiri-style structure, our restraint):
              on-page sections first, then the standalone destinations with ↗. */}
          <div className="flex-1 flex w-full max-w-[420px] mx-auto flex-col justify-center gap-7 py-6">
            <div className="flex flex-col gap-5">
              {navLinks.map((link, i) => {
                const isAnchor = link.href.startsWith('#');
                const itemClassName = 'font-serif text-[28px] md:text-4xl leading-tight transition-opacity duration-300 hover:opacity-60';
                const itemStyle = {
                  color: menuText,
                  opacity: mobileOpen ? 1 : 0,
                  transform: mobileOpen ? 'translateY(0)' : 'translateY(20px)',
                  transition: `all 0.5s ease ${i * 0.07}s`,
                };
                if (!isAnchor) {
                  return (
                    <Link key={link.href} to={link.href} onClick={() => setMobileOpen(false)} className={itemClassName} style={itemStyle}>
                      {link.label}
                    </Link>
                  );
                }
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(e) => { e.preventDefault(); scrollTo(link.href, e.timeStamp); }}
                    className={itemClassName}
                    style={itemStyle}
                  >
                    {link.label}
                  </a>
                );
              })}
            </div>

            <div className="h-px w-full" style={{ background: menuText, opacity: 0.15 }} />

            <div className="flex flex-col gap-4">
              {secondaryLinks.map((item, i) => (
                <a
                  key={item.href}
                  href={item.href}
                  {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className="flex items-center justify-between font-sans text-[16px] transition-opacity duration-300 hover:opacity-60"
                  style={{
                    color: menuText,
                    opacity: mobileOpen ? 0.85 : 0,
                    transform: mobileOpen ? 'translateY(0)' : 'translateY(20px)',
                    transition: `all 0.5s ease ${(navLinks.length + i) * 0.07}s`,
                  }}
                >
                  <span>{item.label}</span>
                  <span aria-hidden="true" className="text-[15px] opacity-60">↗</span>
                </a>
              ))}
            </div>

            {/* Language toggle -- mobile */}
            <button
              onClick={toggle}
              className="self-start font-sans text-[13px] uppercase tracking-[0.15em]"
              style={{ color: menuText, opacity: 0.6 }}
              aria-label={lang === 'th' ? 'EN · TH — เปลี่ยนภาษา' : 'EN · TH — Switch language'}
              data-language-toggle
            >
              <span style={{ opacity: lang === 'en' ? 1 : 0.4 }}>EN</span>
              <span className="mx-1.5 opacity-30">·</span>
              <span style={{ opacity: lang === 'th' ? 1 : 0.4 }}>TH</span>
            </button>
          </div>
        </div>
      </div>
      {anchorNotice && (
        <div role="status" className="fixed right-4 top-20 z-[110] max-w-[calc(100vw-2rem)] rounded-xl border sec-border card-surface px-4 py-3 font-sans text-sm sec-text shadow-sm">
          {anchorNotice.status === 'waiting'
            ? (lang === 'th' ? 'กำลังเปิดส่วนที่เลือก…' : 'Opening the selected section…')
            : (lang === 'th' ? 'ยังเปิดส่วนนี้ไม่ได้' : 'This section could not be opened yet.')}
          {anchorNotice.status === 'unavailable' && (
            <button type="button" className="ml-3 min-h-11 underline underline-offset-4" onClick={event => scrollTo(anchorNotice.href, event.timeStamp)}>
              {lang === 'th' ? 'ลองอีกครั้ง' : 'Try again'}
            </button>
          )}
        </div>
      )}
    </>
  );
};

export default Navigation;
