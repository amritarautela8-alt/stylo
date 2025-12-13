import WardrobePage from './pages/WardrobePage';
import StylingPage from './pages/StylingPage';
import ResalePage from './pages/ResalePage';
import type { ReactNode } from 'react';

interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
}

const routes: RouteConfig[] = [
  {
    name: 'Wardrobe',
    path: '/',
    element: <WardrobePage />
  },
  {
    name: 'Styling',
    path: '/styling',
    element: <StylingPage />
  },
  {
    name: 'Resale',
    path: '/resale',
    element: <ResalePage />
  }
];

export default routes;
