import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import TurnstileEntryGate from './components/TurnstileEntryGate.jsx'
import PenCursor from './components/ui/PenCursor.jsx'
import Landing from './pages/Landing.jsx'

// Halaman admin, legal, order & 404 di-lazy-load supaya bundle landing tetap ramping
const Admin = lazy(() => import('./pages/Admin.jsx'))
const PortfolioPage = lazy(() => import('./pages/PortfolioPage.jsx'))
const PortfolioDetailPage = lazy(() => import('./pages/PortfolioDetailPage.jsx'))
const ServiceLandingPage = lazy(() => import('./pages/ServiceLandingPage.jsx'))
const OrderPage = lazy(() => import('./pages/OrderPage.jsx'))
const OrderBumperPage = lazy(() => import('./pages/OrderBumperPage.jsx'))
const TrackOrderPage = lazy(() => import('./pages/TrackOrderPage.jsx'))
const InvoicePage = lazy(() => import('./pages/InvoicePage.jsx'))
const GuidesPage = lazy(() => import('./pages/GuidesPage.jsx'))
const GuideDetailPage = lazy(() => import('./pages/GuideDetailPage.jsx'))
const Terms = lazy(() => import('./pages/Terms.jsx'))
const Privacy = lazy(() => import('./pages/Privacy.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

const ADMIN_ROUTE = import.meta.env.VITE_ADMIN_ROUTE || '/admin-akv'

function PageLoader() {
  return (
    <div className="flex min-h-[100svh] items-center justify-center bg-akv-pale">
      <p className="text-sm font-bold text-akv-navy/50">Loading…</p>
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <TurnstileEntryGate />
      <PenCursor />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/portofolio" element={<PortfolioPage />} />
          <Route path="/portofolio/:slug" element={<PortfolioDetailPage />} />
          <Route path="/portfolio" element={<Navigate to="/portofolio" replace />} />
          <Route path="/layanan/:slug" element={<ServiceLandingPage />} />
          <Route path="/order" element={<OrderPage />} />
          <Route path="/order-bumper" element={<OrderBumperPage />} />
          <Route path="/lacak-order" element={<TrackOrderPage />} />
          <Route path="/lacak-order/:code" element={<TrackOrderPage />} />
          <Route path="/invoice/:code" element={<InvoicePage />} />
          <Route path="/panduan" element={<GuidesPage />} />
          <Route path="/panduan/:slug" element={<GuideDetailPage />} />
          <Route path="/artikel" element={<Navigate to="/panduan" replace />} />
          <Route path="/blog" element={<Navigate to="/panduan" replace />} />
          <Route path="/syarat-ketentuan" element={<Terms />} />
          <Route path="/privasi" element={<Privacy />} />
          <Route path={ADMIN_ROUTE} element={<Admin />} />
          <Route path="/admin" element={<Navigate to={ADMIN_ROUTE} replace />} />
          <Route path="/login" element={<Navigate to={ADMIN_ROUTE} replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}
