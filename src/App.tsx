import { useEffect } from 'react';
import { AppShell } from './app/AppShell';
import { resolveRoute } from './app/routeTable';
import { REDIRECTS, ROUTES } from './app/routes';
import { navigate, useHashLocation } from './lib/router/useHashLocation';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  const { path, query } = useHashLocation();
  const resolution = resolveRoute(path, ROUTES, REDIRECTS);
  const redirectTo = resolution.kind === 'redirect' ? resolution.to : null;

  useEffect(() => {
    // Replace (not push) so the back button does not bounce into the redirect.
    if (redirectTo) navigate(redirectTo, { query, replace: true });
  }, [redirectTo, query]);

  if (resolution.kind === 'redirect') return null;

  if (resolution.kind === 'not-found') {
    return <AppShell path={resolution.path} title="Sayfa bulunamadı" Page={NotFoundPage} />;
  }

  const { route } = resolution;
  return (
    <AppShell path={route.path} title={route.title} Page={route.Page} Inspector={route.Inspector} />
  );
}
