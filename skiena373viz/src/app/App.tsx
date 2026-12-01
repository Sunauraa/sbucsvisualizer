import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { isExample, moduleInfo } from '@core';
import { ErrorBoundary, ModulesContext } from '@ui';
import { Home } from './Home';
import { ModulePage } from './ModulePage';
import { loadRegistry } from './registry';
import type { Registry } from './registry';
import { parseHash, useHash } from './route';

export const COURSE = 'CSE 373';

/**
 * The page around this app is the main site's (index.html: site bar, footer). The app fills in the page heading and the
 * content, and keeps the breadcrumb in the site bar (#crumbs) pointing at the module on screen.
 */
export function App({ load = loadRegistry }: { readonly load?: () => Promise<Registry> }) {
  const [registry, setRegistry] = useState<Registry | null>(null);
  const hash = useHash();
  const route = useMemo(() => parseHash(hash), [hash]);
  const main = useRef<HTMLElement>(null);
  const place = `${route.moduleId ?? ''}/${route.viewId ?? ''}`;
  const shown = useRef(place);

  useEffect(() => {
    let live = true;
    void load().then((found) => {
      if (live) setRegistry(found);
    });
    return () => {
      live = false;
    };
  }, [load]);

  const module = registry?.modules.find((m) => m.id === route.moduleId);
  // The worked example is scaffolding: it stays reachable at #/example, but is not a course module in the nav or in useModules().
  const courseModules = useMemo(() => (registry?.modules ?? []).filter((m) => !isExample(m.id)), [registry]);
  const title = route.moduleId === null ? null : (moduleInfo(route.moduleId)?.title ?? null);
  useEffect(() => {
    document.title = title ? `${title} · ${COURSE}` : COURSE;
  }, [title]);

  // The site's skip link points at #content, which would be read as a route here: it moves focus instead.
  useEffect(() => {
    const skip = document.querySelector<HTMLAnchorElement>('a.skip');
    if (!skip) return undefined;
    const go = (event: Event): void => {
      event.preventDefault();
      main.current?.focus();
    };
    skip.addEventListener('click', go);
    return () => skip.removeEventListener('click', go);
  }, []);

  // Real navigation moves focus to the heading; parameter updates do not touch focus or scroll.
  useEffect(() => {
    if (shown.current === place) return;
    shown.current = place;
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>('.page-head h1')?.focus({ preventScroll: true });
  }, [place]);

  const crumbs = typeof document === 'undefined' ? null : document.getElementById('crumbs');
  const heading = route.moduleId === null ? COURSE : (title ?? 'Page not found');

  return (
    <ModulesContext.Provider value={courseModules}>
      {crumbs ? createPortal(<Crumbs title={route.moduleId === null ? null : heading} />, crumbs) : null}
      <section className="page-head" aria-label="Page heading">
        <div className="wrap">
          <div className="page-title">
            <h1 tabIndex={-1}>{heading}</h1>
          </div>
        </div>
      </section>
      <main id="content" ref={main} tabIndex={-1} className="wrap v373">
        <ErrorBoundary resetKey={place}>
          {registry === null ? <p className="muted" role="status">Loading…</p> : null}
          {registry && route.moduleId === null ? <Home modules={courseModules} failures={registry.failures} /> : null}
          {module ? <ModulePage module={module} route={route} /> : null}
          {registry && route.moduleId !== null && !module ? <Missing id={route.moduleId} registry={registry} /> : null}
        </ErrorBoundary>
      </main>
    </ModulesContext.Provider>
  );
}

function Crumbs({ title }: { readonly title: string | null }) {
  if (title === null) return <span className="crumb-cur" aria-current="page">{COURSE}</span>;
  return (
    <>
      <a href="#/">{COURSE}</a>
      <span className="sl" aria-hidden="true">/</span>
      <span className="crumb-cur" aria-current="page">{title}</span>
    </>
  );
}

function Missing({ id, registry }: { readonly id: string; readonly registry: Registry }) {
  const failure = registry.failures.find((f) => f.folder === id);
  const info = moduleInfo(id);
  return (
    <section className="section">
      <p>
        {failure ? `This module could not load: ${failure.problems.join('; ')}.` : null}
        {!failure && info ? 'This module is not built yet.' : null}
        {!failure && !info ? `There is no module called “${id}”.` : null}
      </p>
      <p><a href="#/">All {COURSE} modules</a></p>
    </section>
  );
}
