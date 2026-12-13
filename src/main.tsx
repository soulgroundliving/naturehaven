import { StrictMode, Suspense, lazy, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import ConsentAnalytics from '@/components/ConsentAnalytics'
import CookieConsent from '@/components/CookieConsent'
import { capturePlacesSnapshot } from '@/lib/placesSnapshot'
import { TimeOfDayProvider } from '@/contexts/TimeOfDayContext'
import { LanguageProvider } from '@/contexts/LanguageContext'
// Brand typography — IBM Plex Sans Thai Looped (Thai + Latin in one family),
// self-hosted via @fontsource. Same face as the resident app: one brand, one
// voice. DM Serif Display uses the identical Google Fonts v17 files locally.
import '@fontsource/ibm-plex-sans-thai-looped/300.css'
import '@fontsource/ibm-plex-sans-thai-looped/400.css'
import '@fontsource/ibm-plex-sans-thai-looped/500.css'
import '@fontsource/ibm-plex-sans-thai-looped/600.css'
import './styles/dm-serif-display.css'
import './index.css'
import ScrollToTop from '@/components/ScrollToTop'
import RouteStructuredData from '@/components/RouteStructuredData'

// Journal routes are real prerendered pages (tools/prerender.mjs renders
// every route to dist/<route>/index.html), so each article is crawlable HTML.
// The homepage stays exactly as it was — the router wraps around it.
const loadHome = () => import('./App.tsx')
const App = lazy(loadHome)
const JournalPage = lazy(() => import('@/pages/JournalPage'))
const ArticlePage = lazy(() => import('@/pages/ArticlePage'))
const LinksPage = lazy(() => import('@/pages/LinksPage'))
const CollectionPage = lazy(() => import('@/pages/CollectionPage'))
const ResidencePage = lazy(() => import('@/pages/ResidencePage'))
// Structure-only shell, not yet linked from anywhere or prerendered — see
// AboutPage.tsx for why. Reachable at /about in local dev for review only.
const AboutPage = lazy(() => import('@/pages/AboutPage'))
const PlacesPage = lazy(() => import('@/pages/PlacesPage'))
const PrivacyPage = lazy(() => import('@/pages/PrivacyPage'))
// Every Journal block type on one page, for checking blocks by eye and for
// tools/test-journal-blocks.mjs. import.meta.env.DEV is a build-time constant,
// so in a production build this is `null` and the chunk is never emitted.
const JournalSandbox = import.meta.env.DEV ? lazy(() => import('@/pages/JournalSandbox')) : null

// ScrollToTop and RouteStructuredData mount before <Routes> so navigation
// resets the scroll position and schema before route content is prerendered.
capturePlacesSnapshot(document)
function mount(Home: ComponentType = App) {
  createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TimeOfDayProvider>
      <LanguageProvider>
        <BrowserRouter>
          <ScrollToTop />
          <RouteStructuredData />
          <Routes>
            <Route path="/" element={<Suspense fallback={null}><Home /></Suspense>} />
            <Route
              path="/journal"
              element={
                <Suspense fallback={null}>
                  <JournalPage />
                </Suspense>
              }
            />
            <Route
              path="/journal/:slug"
              element={
                <Suspense fallback={null}>
                  <ArticlePage />
                </Suspense>
              }
            />
            <Route
              path="/links"
              element={
                <Suspense fallback={null}>
                  <LinksPage />
                </Suspense>
              }
            />
            <Route
              path="/collections/:slug"
              element={
                <Suspense fallback={null}>
                  <CollectionPage />
                </Suspense>
              }
            />
            <Route
              path="/residence"
              element={
                <Suspense fallback={null}>
                  <ResidencePage />
                </Suspense>
              }
            />
            <Route
              path="/about"
              element={
                <Suspense fallback={null}>
                  <AboutPage />
                </Suspense>
              }
            />
            <Route
              path="/places"
              element={
                <Suspense fallback={null}>
                  <PlacesPage />
                </Suspense>
              }
            />
            <Route
              path="/privacy"
              element={
                <Suspense fallback={null}>
                  <PrivacyPage />
                </Suspense>
              }
            />
            {JournalSandbox && (
              <Route
                path="/journal-sandbox"
                element={
                  <Suspense fallback={null}>
                    <JournalSandbox />
                  </Suspense>
                }
              />
            )}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          {/* Traffic analytics is opt-in and checks the current choice before every event. */}
          <CookieConsent />
          <ConsentAnalytics />
        </BrowserRouter>
      </LanguageProvider>
    </TimeOfDayProvider>
  </StrictMode>,
  )
}

// Keep the prerendered homepage visible while its route-only bundle loads;
// secondary routes no longer download the homepage/animation bundle first.
if (window.location.pathname === '/') {
  void loadHome().then(({ default: Home }) => mount(Home)).catch((error: unknown) => {
    // Do not destroy the prerendered page on a failed initial chunk fetch.
    console.error('Could not load homepage; preserved static content.', error)
    document.getElementById('nh-prelock')?.remove()
    const message = document.createElement('p')
    message.setAttribute('role', 'alert')
    message.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:9999;padding:12px;background:#fff;color:#202522;text-align:center'
    const english = new URLSearchParams(location.search).get('lang') === 'en' || document.documentElement.lang === 'en'
    message.append(english ? 'Some features could not load. ' : 'โหลดบางฟังก์ชันไม่สำเร็จ ')
    const reload = document.createElement('button')
    reload.type = 'button'
    reload.textContent = english ? 'Reload page' : 'โหลดหน้าใหม่'
    reload.style.cssText = 'min-height:44px;padding:0 12px;text-decoration:underline'
    reload.addEventListener('click', () => location.reload())
    message.append(reload)
    document.body.append(message)
  })
} else {
  mount()
}
