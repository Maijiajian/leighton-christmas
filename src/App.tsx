import { Home } from './pages/Home';
import { Admin } from './pages/Admin';

export function App() {
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  if (path === '/admin' || path.startsWith('/admin/')) {
    return <Admin />;
  }
  return <Home />;
}
