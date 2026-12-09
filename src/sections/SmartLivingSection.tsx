import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { TR } from '@/lib/translations';
import { PROPERTY } from '@/data/propertyFacts';
import { LineIcon } from '@/components/icons';
import { isPrerender } from '@/lib/isPrerender';

const POSTER = '/assets/green/greeting-poster.png';
const MOTION = '/assets/green/greeting-loop.webp';
const COPY = {
  th: { title: 'รู้จักกรีน', title2: 'ผู้ช่วยของบ้านคุณ', intro: 'ผู้ช่วยดิจิทัลของ Nature Haven ใน LINE คุยได้ตั้งแต่กำลังหาห้อง', topics: ['ห้องและค่าใช้จ่าย', 'สัตว์เลี้ยง', 'ย่านสายไหม'], cta: 'ทักกรีนใน LINE', greeting: 'สวัสดีค่ะ กรีนเองค่ะ', message: 'เรื่องห้องพัก สัตว์เลี้ยง หรือชีวิตแถวสายไหม ถามกรีนได้เลยนะคะ', example: 'ตัวอย่างข้อความจากกรีน', care: 'เมื่อย้ายมาอยู่ กรีนช่วยอะไรได้อีก', careIntro: 'บริการสำหรับลูกบ้านที่เชื่อมบัญชีแล้ว', building: 'ระบบอาคารและความสะดวกสบาย', design: 'การออกแบบและวัสดุ', lasting: 'สร้างให้อยู่ได้นาน ให้ความสบายเป็นส่วนหนึ่งของทุกวัน', pause: 'หยุดแอนิเมชันกรีน', play: 'เล่นแอนิเมชันกรีน', alt: 'กรีนในชุดใบไม้ยกมือทักทาย' },
  en: { title: 'Meet Green', title2: 'Your home companion.', intro: 'Nature Haven’s digital assistant on LINE. Ask Green even before moving in.', topics: ['Rooms & costs', 'Pets', 'Sai Mai neighbourhood'], cta: 'Chat with Green on LINE', greeting: 'Hello, I’m Green.', message: 'Ask me about rooms, pets or life around Sai Mai. I’m here to help.', example: 'Example greeting from Green', care: 'How Green helps after you move in', careIntro: 'Services for residents with linked accounts', building: 'Building and everyday comforts', design: 'Design and materials', lasting: 'Designed to last, with comfort in the everyday.', pause: 'Pause Green’s animation', play: 'Play Green’s animation', alt: 'Green in a leaf outfit waving hello' },
};

function GreenGreeting({ alt, pause, play }: { alt: string; pause: string; play: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [pageVisible, setPageVisible] = useState(false);
  const src = visible && !paused && !reduced && pageVisible && !isPrerender() ? MOTION : POSTER;
  useEffect(() => {
    if (isPrerender() || !stage.current) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    update(); media.addEventListener('change', update);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.15 });
    observer.observe(stage.current);
    return () => { observer.disconnect(); media.removeEventListener('change', update); };
  }, []);
  useEffect(() => {
    const update = () => setPageVisible(!document.hidden);
    update(); document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return <div ref={stage} className="relative min-w-0 self-center">
    <img src={src} alt={alt} width={512} height={512} loading="lazy" decoding="async" className="block aspect-square w-full max-w-[270px] object-contain mx-auto" />
    {!reduced && <button type="button" onClick={() => setPaused(p => !p)} aria-label={paused ? play : pause} className="absolute bottom-0 right-0 min-h-11 min-w-11 rounded-full sec-text-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" title={paused ? play : pause}>{paused ? '▶' : 'Ⅱ'}</button>}
  </div>;
}

export default function SmartLivingSection() {
  const { lang } = useLanguage(); const c = COPY[lang]; const sl = TR.smart;
  return <section id="smart-living" className="py-8 sm:py-14 lg:py-20 frosted-section backdrop-blur-xl">
    <div className="container-main">
      <div className="grid grid-cols-1 lg:grid-cols-[.85fr_1.3fr] items-center gap-x-12 gap-y-3 lg:gap-y-6">
        <div className="min-w-0 order-1 lg:col-start-1 lg:row-start-1">
          <p className="section-label sec-text-60 tracking-[.17em] mb-2">Quietly Connected</p>
          <h2 className="font-serif text-[30px] md:text-4xl lg:text-[44px] leading-[1.2] sec-text mb-2">{c.title}<br/>{c.title2}</h2>
          <p className="font-sans text-[15px] sec-text-70 leading-relaxed max-w-md">{c.intro}</p>
        </div>
        <div className="relative isolate grid grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] items-center gap-2 sm:gap-4 min-w-0 order-2 lg:col-start-2 lg:row-start-1 lg:row-span-2">
          <div aria-hidden="true" className="absolute -z-10 inset-0 pointer-events-none" style={{background:'radial-gradient(ellipse at 35% 50%, rgba(145,168,124,.24), transparent 68%)'}}/>
          <GreenGreeting alt={c.alt} pause={c.pause} play={c.play}/>
          <div className="min-w-0">
            <p className="section-label sec-text-70 tracking-[.15em] mb-2">GREEN</p>
            <div className="relative rounded-2xl bg-[#F1EFE4] text-[#2C4033] px-3 py-3 md:p-5 shadow-sm">
              <span aria-hidden="true" className="absolute size-3 bg-[#F1EFE4] rotate-45 -left-1.5 top-7 rounded-[2px]" />
              <p className="relative font-medium text-[16px] md:text-lg mb-1">{c.greeting}</p>
              <p className="relative font-sans text-[14px] md:text-[15px] leading-relaxed">{c.message}</p>
            </div>
            <p className="text-[11px] sec-text-70 text-right mt-2">{c.example}</p>
          </div>
        </div>
        <div className="min-w-0 order-3 lg:col-start-1 lg:row-start-2">
          <ul className="flex flex-wrap gap-x-3 gap-y-1 mb-3 font-sans text-[13px] sec-text-80">{c.topics.map(topic => <li key={topic} className="before:content-['·'] before:mr-2 first:before:hidden">{topic}</li>)}</ul>
          <a href={PROPERTY.lineUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-full px-5 py-3 font-medium text-white bg-[#3D5A4C] hover:bg-[#314a3e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"><LineIcon size={18}/>{c.cta}<span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <div className="mt-5 lg:mt-9 border-t sec-border">
        <details className="border-b sec-border py-1 lg:py-2">
          <summary className="cursor-pointer min-h-11 flex items-center justify-between gap-3 sec-text-90 text-sm list-none">{c.care}<span aria-hidden="true">＋</span></summary>
          <p className="sec-text-70 text-sm mb-3">{c.careIntro}</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3">{[...sl.appFeatures[lang], sl.phone.tiles[lang][2], sl.phone.tiles[lang][5]].map(item => <li key={'label' in item ? item.label : item.title} className="text-sm sec-text-80">{'label' in item ? item.label : item.title}{item.sub && <span className="block sec-text-70 text-xs mt-1">{item === sl.phone.tiles[lang][5] ? (lang === 'th' ? 'ข้อมูลคุณภาพอากาศ' : 'Air quality information') : item.sub}</span>}</li>)}</ul>
        </details>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-6 items-end pt-4 pb-2 lg:pt-7">
          <div><p className="section-label sec-text-60 tracking-[.17em] mb-2">Sustainable by Intention</p><h3 className="font-serif text-3xl lg:text-[42px] sec-text">Built to Last.</h3></div>
          <p className="sec-text-70 text-sm leading-relaxed">{c.lasting}</p>
        </div>
        <details className="border-b sec-border py-1 lg:py-2"><summary className="cursor-pointer min-h-11 flex items-center justify-between gap-3 sec-text-90 text-sm list-none">{c.design}<span aria-hidden="true">＋</span></summary><ul className="space-y-3 pb-3">{sl.sustainable[lang].map(item => <li key={item.title}><p className="font-medium text-sm sec-text-90">{item.title}</p><p className="text-sm sec-text-70">{item.body}</p></li>)}</ul></details>
        <details className="border-b sec-border py-1 lg:py-2"><summary className="cursor-pointer min-h-11 flex items-center justify-between gap-3 sec-text-90 text-sm list-none">{c.building}<span aria-hidden="true">＋</span></summary><ul className="space-y-3 pb-3">{sl.features[lang].map(item => <li key={item.label}><p className="font-medium text-sm sec-text-90">{item.label}</p><p className="text-sm sec-text-70">{item.sub}</p></li>)}</ul></details>
        <p className="mt-4 lg:mt-6 text-center italic font-serif text-lg md:text-xl sec-text-70">Life at Its Own Rhythm.</p>
      </div>
    </div>
  </section>;
}
