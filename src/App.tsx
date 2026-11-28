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

  // While the URL is being rewritten, render the target directly so the shell
  // stays mounted (no blank frame, no lost drawer or focus state).
  const target = redirectTo ? resolveRoute(redirectTo, ROUTES) : resolution;

  if (target.kind !== 'page') {
    return <AppShell path={path} title="Sayfa bulunamadı" Page={NotFoundPage} />;
  }

  const { route } = target;
  return (
    <AppShell path={route.path} title={route.title} Page={route.Page} Inspector={route.Inspector} wide={route.wide} />
  );
}
