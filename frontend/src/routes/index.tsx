import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import Home from '@/pages/Home';
import About from '@/pages/About';
import Services from '@/pages/Services';
import Portfolio from '@/pages/Portfolio';
import Booking from '@/pages/Booking';
import Contact from '@/pages/Contact';
import Faq from '@/pages/Faq';
import Privacy from '@/pages/Privacy';
import Credits from '@/pages/Credits';

const Admin = lazy(() => import('@/pages/admin/AdminApp'));
import NotFound from '@/pages/NotFound';

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/about', element: <About /> },
      { path: '/services', element: <Services /> },
      { path: '/portfolio', element: <Portfolio /> },
      { path: '/booking', element: <Booking /> },
      { path: '/contact', element: <Contact /> },
      { path: '/faq', element: <Faq /> },
      { path: '/privacy', element: <Privacy /> },
      { path: '/credits', element: <Credits /> },
      { path: '/admin', element: <Suspense fallback={null}><Admin /></Suspense> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
