import { lazy, Suspense } from 'react';
import { Home } from './pages/Home';

// 管理员后台只在 /admin 用到，单独打包，访客不用下载这几万字节
const Admin = lazy(() => import('./pages/Admin').then((m) => ({ default: m.Admin })));

export function App() {
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  if (path === '/admin' || path.startsWith('/admin/')) {
    return (
      <Suspense
        fallback={
          <div className="boot-screen">
            <div className="boot-inner">
              <span className="boot-star" aria-hidden="true">
                ✦
              </span>
              <p>正在打开管理员后台…</p>
            </div>
          </div>
        }
      >
        <Admin />
      </Suspense>
    );
  }
  return <Home />;
}
