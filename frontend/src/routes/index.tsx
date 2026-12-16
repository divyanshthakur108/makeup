import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import Home from '@/pages/Home';

/** Loads a page's code only when it is first visited (the previous page stays on screen until it is ready). */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default });

const Admin = lazy(() => import('@/pages/admin/AdminApp'));

export const router = createBrowserRouter([
  {
    element: <Layout />,
    // shown only while the first page chunk loads on a direct visit
    hydrateFallbackElement: <div className="min-h-screen bg-ivory" aria-busy="true" />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/about', lazy: page(() => import('@/pages/About')) },
      { path: '/services', lazy: page(() => import('@/pages/Services')) },
      { path: '/portfolio', lazy: page(() => import('@/pages/Portfolio')) },
      { path: '/booking', lazy: page(() => import('@/pages/Booking')) },
      { path: '/contact', lazy: page(() => import('@/pages/Contact')) },
      { path: '/faq', lazy: page(() => import('@/pages/Faq')) },
      { path: '/privacy', lazy: page(() => import('@/pages/Privacy')) },
      { path: '/credits', lazy: page(() => import('@/pages/Credits')) },
      { path: '/admin', element: <Suspense fallback={null}><Admin /></Suspense> },
      { path: '*', lazy: page(() => import('@/pages/NotFound')) },
    ],
  },
]);
