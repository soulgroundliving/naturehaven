import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { TR } from '@/lib/translations';
import { PROPERTY } from '@/data/propertyFacts';
import { createPortal } from 'react-dom';
import useDialog from '@/hooks/useDialog';
import { CONSENT_KEY } from '@/lib/analyticsConsent';
import { analyticsAllowed, currentAnalyticsChoice, saveAnalyticsChoice } from '@/lib/browserAnalyticsConsent';
import { googleAnalyticsConfigured } from '@/lib/siteMeasurement';

function Preferences({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const opener = useRef(document.activeElement as HTMLElement | null);
  useDialog(ref, onClose);
  useEffect(() => () => { if (opener.current?.isConnected) opener.current.focus(); }, []);
  return createPortal(<div ref={ref} role="dialog" aria-modal="true" aria-labelledby="cookie-preferences-title" tabIndex={-1} className="fixed inset-0 z-[210] flex items-center justify-center p-4 bg-black/30">{children}</div>, document.body);
}

export default function CookieConsent() {
  const { lang } = useLanguage();
  const t = TR.cookieNotice;
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    try { return !localStorage.getItem(CONSENT_KEY) || (googleAnalyticsConfigured && !currentAnalyticsChoice()); } catch { return true; }
  });
  const [showCustomize, setShowCustomize] = useState(false);
  const [analyticsChecked, setAnalyticsChecked] = useState(false);

  useEffect(() => {
    const open = () => { setAnalyticsChecked(analyticsAllowed()); setVisible(true); setShowCustomize(true); };
    window.addEventListener('nh-open-consent', open);
    return () => window.removeEventListener('nh-open-consent', open);
  }, []);

  if (!visible) return null;

  const saveChoice = (analytics: boolean) => { saveAnalyticsChoice(analytics); setVisible(false); setShowCustomize(false); };
  const handleAccept = () => saveChoice(true);
  const handleReject = () => saveChoice(false);
  const handleCustomizeSave = () => saveChoice(analyticsChecked);

  return (
    <>
      {showCustomize && (
      <Preferences onClose={() => setShowCustomize(false)}>
        <div className="bg-pure-white rounded-2xl max-w-sm w-full px-6 py-6 font-sans"
          style={{
            boxShadow: '0 12px 32px -8px rgba(31,27,22,0.28), 0 4px 12px rgba(31,27,22,0.12)',
          }}
        >
          <h2 id="cookie-preferences-title" className="text-base font-semibold text-dark-charcoal mb-4">
            {lang === 'th' ? 'ตั้งค่าการจัดเก็บข้อมูล' : 'Cookie Preferences'}
          </h2>

          <div className="space-y-3 mb-6">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked={true}
                disabled
                className="mt-1 w-4 h-4 rounded accent-sage-green cursor-not-allowed"
              />
              <div>
                <div className="text-[13px] font-medium text-dark-charcoal">
                  {lang === 'th' ? 'จำเป็น' : 'Functional'}
                </div>
                <p className="text-[12px] text-gray-600 mt-0.5">
                  {lang === 'th'
                    ? 'การตั้งค่าภาษา และฟีเจอร์พื้นฐาน (บังคับ)'
                    : 'Language preferences and essential features (always on)'
                  }
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={analyticsChecked}
                onChange={(e) => setAnalyticsChecked(e.target.checked)}
                className="mt-1 w-4 h-4 rounded accent-sage-green"
              />
              <div>
                <div className="text-[13px] font-medium text-dark-charcoal">
                  {lang === 'th' ? 'การวิเคราะห์' : 'Analytics'}
                </div>
                <p className="text-[12px] text-gray-600 mt-0.5">
                  {lang === 'th'
                    ? 'ช่วยให้เราเข้าใจการใช้งานและประสิทธิภาพเว็บไซต์ โดยอาจใช้คุกกี้เมื่อเปิด Google Analytics'
                    : 'Help us understand use and performance; Google Analytics may use cookies when configured'
                  }
                </p>
              </div>
            </label>
          </div>

          <p className="text-[12px] text-gray-600 mb-5">
            {lang === 'th'
              ? 'สำหรับรายละเอียดเพิ่มเติม โปรดอ่าน'
              : 'For more details, see our'
            }{' '}
            <a
              href={PROPERTY.privacyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-sage-green transition-colors"
            >
              {lang === 'th' ? 'นโยบายความเป็นส่วนตัว' : 'Privacy Policy'}
            </a>
          </p>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowCustomize(false)}
              className="min-h-11 flex-1 rounded-full bg-gray-100 hover:bg-gray-200 text-dark-charcoal px-4 py-2 text-[13px] font-medium transition-colors duration-200"
            >
              {lang === 'th' ? 'ย้อนกลับ' : 'Back'}
            </button>
            <button
              type="button"
              onClick={handleCustomizeSave}
              className="min-h-11 flex-1 rounded-full bg-[var(--cta-bg,#3D5A4C)] hover:bg-[var(--cta-bg-hover,#4a6e5d)] text-pure-white px-4 py-2 text-[13px] font-medium transition-colors duration-200"
            >
              {lang === 'th' ? 'บันทึกการตั้งค่า' : 'Save preferences'}
            </button>
          </div>
        </div>
      </Preferences>
      )}
    <div
      hidden={showCustomize}
      role="region"
      aria-label={lang === 'th' ? 'การแจ้งเตือนเรื่องการจัดเก็บข้อมูล' : 'Cookie notice'}
      className="fixed left-4 right-4 sm:right-auto sm:max-w-sm z-[55] bg-pure-white rounded-2xl px-5 py-4 font-sans bottom-[calc(env(safe-area-inset-bottom,0px)+84px)] md:bottom-[calc(env(safe-area-inset-bottom,0px)+16px)]"
      style={{
        boxShadow: '0 12px 32px -8px rgba(31,27,22,0.28), 0 4px 12px rgba(31,27,22,0.12)',
      }}
    >
      <p className="text-[13px] leading-relaxed text-dark-charcoal">
        {t.message[lang]}{' '}
        <a
          href={PROPERTY.privacyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-sage-green transition-colors duration-200"
        >
          {lang === 'th' ? 'นโยบายความเป็นส่วนตัว' : 'Privacy Policy'}
        </a>
      </p>
      <div className="mt-4 flex gap-2 flex-wrap">
        <button
          type="button"
          onClick={handleReject}
          className="min-h-11 rounded-full bg-gray-100 hover:bg-gray-200 text-dark-charcoal px-4 py-2 text-[13px] font-medium transition-colors duration-200"
        >
          {t.reject[lang]}
        </button>
        <button
          type="button"
          onClick={() => { setAnalyticsChecked(analyticsAllowed()); setShowCustomize(true); }}
          className="min-h-11 rounded-full bg-gray-100 hover:bg-gray-200 text-dark-charcoal px-4 py-2 text-[13px] font-medium transition-colors duration-200"
        >
          {t.customize[lang]}
        </button>
        <button
          type="button"
          onClick={handleAccept}
          className="min-h-11 rounded-full bg-[var(--cta-bg,#3D5A4C)] hover:bg-[var(--cta-bg-hover,#4a6e5d)] text-pure-white px-4 py-2 text-[13px] font-medium transition-colors duration-200"
        >
          {t.accept[lang]}
        </button>
      </div>
    </div>
    </>
  );
}
