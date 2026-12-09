import { StrictMode, Suspense, lazy } from 'react'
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
import App from './App.tsx'
import ScrollToTop from '@/components/ScrollToTop'
import RouteStructuredData from '@/components/RouteStructuredData'

// Journal routes are real prerendered pages (tools/prerender.mjs renders
// every route to dist/<route>/index.html), so each article is crawlable HTML.
// The homepage stays exactly as it was — the router wraps around it.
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
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TimeOfDayProvider>
      <LanguageProvider>
        <BrowserRouter>
          <ScrollToTop />
          <RouteStructuredData />
          <Routes>
            <Route path="/" element={<App />} />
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
