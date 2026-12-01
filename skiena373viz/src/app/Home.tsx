import type { ReactNode } from 'react';
import { EXAMPLE_MODULE, SYLLABUS } from '@core';
import type { ModuleManifest } from '@core';
import { Notice } from '@ui';
import type { ModuleFailure } from './registry';
import { formatHash } from './route';

export const viewHref = (moduleId: string, viewId: string | null = null, params: Readonly<Record<string, string>> = {}): string =>
  formatHash({ moduleId, viewId, params });

/** The subset of `params` named by `keys`, in the order of `keys`. */
export function pickParams(params: Readonly<Record<string, string>>, keys: readonly string[] = []): Record<string, string> {
  const picked: Record<string, string> = {};
  for (const key of keys) {
    const value = params[key];
    if (value !== undefined) picked[key] = value;
  }
  return picked;
}

/** The course page: one card per module, drawn like the CSE 214 course page (cse214/index.html). */
export function Home({ modules, failures }: { readonly modules: readonly ModuleManifest[]; readonly failures: readonly ModuleFailure[] }) {
  return (
    <section className="section" aria-label="Modules">
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <marker id="ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path className="ah" d="M0 0 L8 4 L0 8z" /></marker>
        </defs>
      </svg>
      {failures.map((failure) => (
        <Notice key={failure.folder} tone="error">The {failure.folder} module could not load: {failure.problems.join('; ')}.</Notice>
      ))}
      <ol className="tiles" role="list">
        {SYLLABUS.map((info) => {
          const built = modules.some((m) => m.id === info.id);
          const body = (
            <>
              <span className="pic-wrap">{PICTURES[info.id] ?? null}</span>
              <h2>{info.title}</h2>
              <span className={built ? 'card-go' : 'card-go is-off'}>{built ? 'Open module' : 'Not built yet'}</span>
            </>
          );
          return (
            <li key={info.id}>
              {built ? <a className="tile card" href={viewHref(info.id)}>{body}</a> : <div className="tile card soon">{body}</div>}
            </li>
          );
        })}
      </ol>
      <p className="muted small">
        An independent study aid, not affiliated with or endorsed by Stony Brook University or Prof. Steven Skiena. The course
        textbook is <cite>The Algorithm Design Manual</cite> (3rd ed.); explanations and pseudocode here are original.{' '}
        <a href={viewHref(EXAMPLE_MODULE.id)}>The worked example</a> shows how a module records a run and then plays it.
      </p>
    </section>
  );
}

const pic = (children: ReactNode): ReactNode => <svg className="pic" viewBox="0 0 160 90" aria-hidden="true">{children}</svg>;

/** Small line drawings in the style of the CSE 214 cards. */
const PICTURES: Readonly<Record<string, ReactNode>> = {
  analysis: pic(
    <>
      <line x1="20" y1="80" x2="145" y2="80" /><line x1="20" y1="80" x2="20" y2="8" />
      <path className="curve" d="M20 78 L140 66" /><path className="curve" d="M20 78 Q90 74 140 40" /><path className="curve" d="M20 78 Q70 72 105 10" />
    </>,
  ),
  structures: pic(
    <>
      <line x1="80" y1="16" x2="46" y2="46" /><line x1="80" y1="16" x2="114" y2="46" /><line x1="46" y1="46" x2="28" y2="76" /><line x1="46" y1="46" x2="64" y2="76" /><line x1="114" y1="46" x2="132" y2="76" />
      <circle cx="80" cy="16" r="11" /><text x="80" y="16">40</text><circle cx="46" cy="46" r="11" /><text x="46" y="46">20</text>
      <circle className="hl" cx="114" cy="46" r="11" /><text x="114" y="46">60</text><circle cx="28" cy="76" r="11" /><text x="28" y="76">10</text>
      <circle cx="64" cy="76" r="11" /><text x="64" y="76">30</text><circle cx="132" cy="76" r="11" /><text x="132" y="76">70</text>
    </>,
  ),
  sorting: pic(
    <>
      <rect x="18" y="40" width="10" height="20" /><rect x="30" y="26" width="10" height="34" /><rect x="42" y="48" width="10" height="12" /><rect x="54" y="20" width="10" height="40" />
      <rect className="hl" x="96" y="50" width="10" height="10" /><rect className="hl" x="108" y="42" width="10" height="18" /><rect className="hl" x="120" y="30" width="10" height="30" /><rect className="hl" x="132" y="18" width="10" height="42" />
      <line className="arw" x1="70" y1="40" x2="90" y2="40" markerEnd="url(#ah)" />
      <rect x="18" y="68" width="124" height="14" /><line x1="80" y1="68" x2="80" y2="82" />
    </>,
  ),
  graphs: pic(
    <>
      <line x1="30" y1="24" x2="80" y2="12" /><line x1="80" y1="12" x2="132" y2="28" /><line x1="30" y1="24" x2="52" y2="74" /><line x1="52" y1="74" x2="114" y2="74" />
      <line x1="132" y1="28" x2="114" y2="74" /><line x1="80" y1="12" x2="114" y2="74" />
      <circle className="hl" cx="30" cy="24" r="10" /><text x="30" y="24">s</text><circle cx="80" cy="12" r="10" /><text x="80" y="12">a</text>
      <circle cx="132" cy="28" r="10" /><text x="132" y="28">b</text><circle cx="52" cy="74" r="10" /><text x="52" y="74">c</text>
      <circle cx="114" cy="74" r="10" /><text x="114" y="74">t</text>
    </>,
  ),
  dp: pic(
    <>
      {[0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3, 4].map((c) => (
        <rect key={`${r}-${c}`} className={r === 3 && c === 4 ? 'hl' : undefined} x={30 + c * 20} y={8 + r * 19} width="20" height="19" />
      )))}
      <text x="40" y="17.5">0</text><text x="60" y="17.5">1</text><text x="80" y="17.5">2</text><text x="40" y="36.5">1</text><text x="60" y="36.5">0</text>
      <line className="arw" x1="111" y1="55" x2="118" y2="64" markerEnd="url(#ah)" />
    </>,
  ),
  reductions: pic(
    <>
      <rect x="10" y="30" width="54" height="26" /><text x="37" y="43">x∨¬y∨z</text>
      <line className="arw" x1="68" y1="43" x2="92" y2="43" markerEnd="url(#ah)" />
      <line x1="104" y1="22" x2="140" y2="22" /><line x1="104" y1="22" x2="122" y2="66" /><line x1="140" y1="22" x2="122" y2="66" />
      <circle cx="104" cy="22" r="8" /><circle className="hl" cx="140" cy="22" r="8" /><circle cx="122" cy="66" r="8" />
    </>,
  ),
};
