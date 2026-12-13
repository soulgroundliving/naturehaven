import React from 'react';
import { Link } from 'react-router-dom';
import JournalShell from '@/components/JournalShell';
import usePageMeta from '@/hooks/usePageMeta';
import { PROPERTY } from '@/data/propertyFacts';
import { useLanguage } from '@/contexts/LanguageContext';
import { googleAnalyticsConfigured } from '@/lib/siteMeasurement';

// This site's OWN privacy policy — scoped to what naturehaven-living.vercel.app
// itself does. Analytics uses a temporary provider hash after opt-in. The
// cookie banner + footer linked straight to the tenant app's privacy.html,
// which documents an entirely different data set (KYC docs, CCTV, meter
// readings, gamification, marketplace chat, etc.) that a website visitor
// never triggers just by browsing this site. That page is real and still
// governs the tenant app + booking flow — this page links out to it
// (PROPERTY.tenantAppPrivacyUrl) for the moment someone leaves via LINE.
const PrivacyPage: React.FC = () => {
  const { lang } = useLanguage();

  usePageMeta({
    title:
      lang === 'th'
        ? 'นโยบายความเป็นส่วนตัว — Nature Haven'
        : 'Privacy Policy — Nature Haven',
    description:
      lang === 'th'
        ? 'นโยบายความเป็นส่วนตัวของเว็บไซต์ naturehaven-living.vercel.app — เว็บไซต์นี้ใช้การวิเคราะห์เมื่อคุณอนุญาตและไม่มีแบบฟอร์มเก็บข้อมูลส่วนบุคคล'
        : 'Privacy policy for naturehaven-living.vercel.app — optional analytics and no personal-data forms.',
    canonical: `${PROPERTY.url}/privacy`,
  });

  const sections =
    lang === 'th'
      ? [
          {
            h: '1. ขอบเขตของนโยบายนี้',
            body: [
              'นโยบายฉบับนี้ครอบคลุมเฉพาะเว็บไซต์การตลาด naturehaven-living.vercel.app เท่านั้น — ไม่ใช่แอปพลิเคชันสำหรับผู้เช่า (Nature Haven Resident App) ซึ่งเป็นระบบคนละชุดที่เก็บข้อมูลคนละประเภทโดยสิ้นเชิง',
              'หากคุณเป็นผู้เช่าหรือกำลังใช้งานแอปของโครงการอยู่ นโยบายที่ใช้บังคับกับคุณคือนโยบายความเป็นส่วนตัวของแอปผู้เช่า เปิดอ่านได้จากปุ่มด้านบน',
            ],
          },
          {
            h: '2. ข้อมูลที่เว็บไซต์นี้จัดเก็บ',
            body: [
              'เว็บไซต์นี้ไม่มีแบบฟอร์มกรอกข้อมูลส่วนบุคคล ข้อมูลการตั้งค่าที่จำเป็นซึ่งจัดเก็บในเบราว์เซอร์ของคุณมีดังนี้:',
            ],
            list: [
              'nh_lang — ภาษาที่คุณเลือก (ไทย/อังกฤษ) เก็บถาวรใน localStorage',
              'nh_cookie_consent — ตัวเลือกที่คุณกดในแบนเนอร์แจ้งเตือนนี้เอง เก็บถาวรใน localStorage',
            ],
            after: 'ข้อมูลทั้งหมดนี้อยู่ในเบราว์เซอร์ของคุณเท่านั้น ไม่ถูกส่งขึ้นเซิร์ฟเวอร์ของเรา และไม่สามารถระบุตัวตนคุณได้',
          },
          {
            h: '3. การวิเคราะห์เว็บไซต์',
            body: [
              'เมื่อคุณอนุญาต เราวัดประสิทธิภาพหน้าเว็บด้วย Vercel Speed Insights และจำนวนครั้งที่กดลิงก์ LINE เพื่อประเมินความสนใจ โดยไม่เก็บข้อความใน LINE',
              ...(googleAnalyticsConfigured ? ['เว็บไซต์ใช้ Google Analytics 4 หลังได้รับความยินยอมใหม่ ซึ่งอาจตั้งคุกกี้เพื่อวัดการเข้าชมและการคลิกลิงก์ คุณสามารถถอนความยินยอมได้ตลอดเวลาในหน้าตั้งค่า'] : []),
              'เราใช้ Vercel Web Analytics ซึ่งเป็นระบบวิเคราะห์แบบไม่ใช้คุกกี้ (cookieless) เก็บเฉพาะสถิติภาพรวม เช่น หน้าที่มีผู้เข้าชมและเว็บไซต์ต้นทางที่พาคุณมา หลังจากคุณอนุญาต ผู้ให้บริการใช้ hash ชั่วคราวที่รีเซ็ตภายใน 24 ชั่วโมง ไม่ใช่รหัสติดตามถาวรข้ามเว็บไซต์ คุณเปลี่ยนตัวเลือกได้ที่ปุ่มตั้งค่าด้านบน',
            ],
          },
          {
            h: '4. เมื่อคุณออกจากเว็บไซต์นี้ไปที่ LINE',
            body: [
              'ปุ่ม "ทักไลน์" และ "ทักไลน์สอบถาม" ทุกจุดพาคุณออกจากเว็บไซต์นี้ไปยัง LINE Official Account ของโครงการ',
              'ข้อมูลใด ๆ ที่คุณให้ไว้จากจุดนั้นเป็นต้นไป — เช่น ชื่อ เบอร์โทร ความสนใจจองห้อง หรือขั้นตอนทำสัญญาเช่า — อยู่ภายใต้นโยบายความเป็นส่วนตัวของแอปผู้เช่า Nature Haven ซึ่งดำเนินการโดย The Green Haven ไม่ใช่เว็บไซต์นี้',
            ],
          },
          {
            h: '5. สิทธิ์ของคุณ',
            body: [
              'หากมีคำถามเกี่ยวกับข้อมูลวิเคราะห์ ตัวเลือกของคุณ หรือสิทธิในข้อมูล โปรดติดต่อช่องทางความเป็นส่วนตัวด้านล่าง ข้อมูลการจองและข้อมูลผู้เช่าอยู่ภายใต้นโยบายแอปผู้เช่า',
              'หากต้องการล้างข้อมูลที่เก็บในเบราว์เซอร์ ให้ล้างข้อมูลเว็บไซต์ (site data) ของ naturehaven-living.vercel.app ในการตั้งค่าเบราว์เซอร์ของคุณ หากคำถามเกี่ยวข้องกับข้อมูลผู้เช่าหรือการจอง กรุณาติดต่อผ่าน LINE',
            ],
          },
          {
            h: '6. การเปลี่ยนแปลงนโยบาย',
            body: [
              'หากเว็บไซต์นี้เริ่มเก็บข้อมูลเพิ่มเติมในอนาคต (เช่น เพิ่มแบบฟอร์มติดต่อ) เราจะปรับปรุงนโยบายนี้ให้ตรงกับความเป็นจริงก่อนเริ่มใช้งานฟีเจอร์นั้น',
            ],
          },
        ]
      : [
          {
            h: '1. Scope of this policy',
            body: [
              "This policy covers only the marketing website naturehaven-living.vercel.app — not the Nature Haven Resident App, which is a separate system collecting an entirely different set of data.",
              "If you're a tenant or currently using the resident app, the Resident App Privacy Policy applies to that service. Open it using the link above.",
            ],
          },
          {
            h: '2. What this website stores',
            body: ["This website has no data-collection forms. Essential preferences stored in your browser are:"],
            list: [
              'nh_lang — your chosen language (Thai/English), kept permanently in localStorage',
              'nh_cookie_consent — the choice you make in this notice banner, kept permanently in localStorage',
            ],
            after: "All of this lives in your browser only — none of it is sent to our servers, and none of it identifies you.",
          },
          {
            h: '3. Website analytics',
            body: [
              'With your permission we use Vercel Speed Insights to measure page performance and count LINE-link clicks as contact intent. We do not collect LINE message text.',
              ...(googleAnalyticsConfigured ? ['When configured, Google Analytics 4 loads only after renewed consent and may set analytics cookies. You may withdraw consent at any time in preferences.'] : []),
              'We use Vercel Web Analytics, a cookieless analytics system. It records only aggregate statistics — which pages get visited and which sites referred you — after you allow analytics. The provider uses a temporary hash that resets within 24 hours, rather than a persistent cross-site identifier. You can change your choice using the preferences button above.',
            ],
          },
          {
            h: '4. When you leave this site for LINE',
            body: [
              'Every LINE button, such as "Message us on LINE", takes you off this website to the project\'s LINE Official Account.',
              "Anything you provide from that point on — your name, phone number, booking interest, or the lease process — is governed by the Nature Haven Resident App Privacy Policy, operated by The Green Haven, not by this website.",
            ],
          },
          {
            h: '5. Your rights',
            body: [
              "Contact us through the privacy channel below with questions about analytics, your choices or data rights. Booking and resident records are covered by the resident-app policy.",
              'To clear what\'s stored in your browser, clear the site data for naturehaven-living.vercel.app in your browser settings. For anything related to tenant or booking data, please reach us on LINE.',
            ],
          },
          {
            h: '6. Changes to this policy',
            body: [
              "If this website starts collecting more than it does today (for example, a contact form), we'll update this policy to match before that feature goes live.",
            ],
          },
        ];

  return (
    <JournalShell>
      <article className="frosted-page backdrop-blur-xl">
        <div className="container-main py-12 md:py-16">
          <div className="mx-auto w-full max-w-[720px]">
            <Link
              to="/"
              className="font-sans text-xs uppercase tracking-[0.12em] sec-text-60 transition-opacity duration-300 hover:opacity-70"
            >
              ← {lang === 'th' ? 'กลับหน้าแรก' : 'Back home'}
            </Link>

            <h1 className="mt-6 font-serif text-[26px] leading-[1.35] sec-text md:text-4xl md:leading-[1.3]">
              {lang === 'th' ? 'นโยบายความเป็นส่วนตัว' : 'Privacy Policy'}
            </h1>
            <button type="button" onClick={() => window.dispatchEvent(new Event('nh-open-consent'))} className="mt-5 inline-flex min-h-11 items-center rounded-full border sec-border px-5 py-2 font-sans text-sm sec-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-green">{lang === 'th' ? 'ตั้งค่าการวิเคราะห์เว็บไซต์' : 'Analytics preferences'}</button>
            <p className="mt-3 font-sans text-[13px] sec-text-60">
              {lang === 'th'
                ? 'สำหรับเว็บไซต์ naturehaven-living.vercel.app · มีผลบังคับใช้ 31 กรกฎาคม 2569'
                : 'For naturehaven-living.vercel.app · Effective July 31, 2026'}
            </p>

            <div className="mt-8 flex flex-wrap gap-3 rounded-xl border sec-border p-5">
              <a href={PROPERTY.tenantAppPrivacyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-full border sec-border px-5 py-2 font-sans text-sm sec-text underline underline-offset-4">
                {lang === 'th' ? 'นโยบายความเป็นส่วนตัวของแอปผู้เช่า ↗' : 'Resident App Privacy Policy ↗'}
              </a>
              <a href={PROPERTY.lineUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center px-3 py-2 font-sans text-sm sec-text underline underline-offset-4">
                {lang === 'th' ? 'สอบถามเรื่องข้อมูลส่วนบุคคลทาง LINE ↗' : 'Privacy questions on LINE ↗'}
              </a>
            </div>
            <div className="mt-10">
              {sections.map((s, i) => (
                <div key={i} className="mb-9">
                  <h2 className="mb-3 font-sans text-xl font-medium leading-snug sec-text md:text-[22px]">
                    {s.h}
                  </h2>
                  {s.body.map((p, j) => (
                    <p key={j} className="mb-3 font-sans text-[16px] font-light leading-[1.9] sec-text-90">
                      {p}
                    </p>
                  ))}
                  {'list' in s && s.list && (
                    <ul className="mb-3 ml-5 list-disc space-y-1.5 font-sans text-[16px] font-light leading-[1.7] sec-text-90">
                      {s.list.map((li, k) => (
                        <li key={k}>{li}</li>
                      ))}
                    </ul>
                  )}
                  {'after' in s && s.after && (
                    <p className="font-sans text-[16px] font-light leading-[1.9] sec-text-90">{s.after}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </article>
    </JournalShell>
  );
};

export default PrivacyPage;
