import { learningLinks } from '../data/navigation.mjs';

type ScrollPosition = { x: number; y: number };
type NavigationOptions = { restore?: ScrollPosition; contentLink?: boolean; focus?: boolean; popstate?: boolean };

/** Enhance only the seven static learning documents; ordinary hrefs remain the fallback. */
export function initializeLearningNavigation() {
  const paths = new Set(learningLinks.map(link => link.href));
  const shell = document.querySelector<HTMLElement>('.eagle-listing[data-column-section="/learn/"]');
  if (!shell || !paths.has(location.pathname) || shell.dataset.navigationReady) return;
  shell.dataset.navigationReady = 'true';
  const cache = new Map<string, string>([[location.pathname, document.documentElement.outerHTML]]);
  let renderedPath = location.pathname;
  let controller: AbortController | undefined;
  let navigationId = 0;
  let busy = false;
  let scrollFrame = 0;
  const previousRestoration = history.scrollRestoration;
  history.scrollRestoration = 'manual';
  const position = (): ScrollPosition => ({ x: scrollX, y: scrollY });
  const stateWith = (scroll: ScrollPosition) => ({
    ...(history.state && typeof history.state === 'object' ? history.state : {}),
    xingchengLearning: scroll,
  });
  const rememberScroll = () => history.replaceState(stateWith(position()), '');
  rememberScroll();

  const status = document.createElement('p');
  status.className = 'sr-only';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-label', '学习阶段切换状态');
  status.setAttribute('aria-atomic', 'true');
  document.body.append(status);

  function updateSelection(path: string) {
    for (const link of document.querySelectorAll<HTMLAnchorElement>('.eagle-listing-sidebar a,.eagle-listing-mobile-nav a,#primary-nav a')) {
      const target = new URL(link.href);
      if (target.origin !== location.origin || !paths.has(target.pathname)) continue;
      if (target.pathname === path) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }
  updateSelection(renderedPath);

  async function navigate(url: URL, options: NavigationOptions = {}) {
    const id = ++navigationId;
    controller?.abort();
    const request = new AbortController();
    controller = request;
    const savedScroll = options.restore ?? position();
    if (!options.popstate) rememberScroll();
    busy = true;
    const oldContent = shell!.querySelector<HTMLElement>('.eagle-listing-content');
    oldContent?.setAttribute('aria-busy', 'true');
    try {
      let html = cache.get(url.pathname);
      if (!html) {
        const response = await fetch(url.href, { signal: request.signal });
        if (!response.ok || !paths.has(new URL(response.url).pathname)) throw new Error('Learning page unavailable');
        html = await response.text();
      }
      if (id !== navigationId) return;
      const nextDocument = new DOMParser().parseFromString(html, 'text/html');
      const nextContent = nextDocument.querySelector<HTMLElement>('.eagle-listing[data-column-section="/learn/"] .eagle-listing-content');
      if (!nextContent || !oldContent) throw new Error('Learning content unavailable');
      // Learning documents contain static text and links; scripts are never executed by this enhancement.
      nextContent.querySelectorAll('script').forEach(script => script.remove());
      const replacement = document.importNode(nextContent, true);
      cache.set(url.pathname, html);
      oldContent.replaceWith(replacement);
      document.title = nextDocument.title;
      for (const selector of ['meta[name="description"]','meta[property="og:title"]','meta[property="og:description"]','meta[property="og:image"]']) {
        const next = nextDocument.querySelector<HTMLMetaElement>(selector);
        const current = document.querySelector<HTMLMetaElement>(selector);
        if (next && current) current.content = next.content;
      }
      const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      const nextCanonical = nextDocument.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (canonical && nextCanonical) canonical.href = nextCanonical.href;
      const targetScroll = options.contentLink
        ? { x: savedScroll.x, y: replacement.getBoundingClientRect().top + scrollY - 16 }
        : savedScroll;
      if (!options.popstate) history.pushState(stateWith(targetScroll), '', url.pathname);
      renderedPath = url.pathname;
      updateSelection(renderedPath);
      const heading = replacement.querySelector<HTMLElement>('h1');
      if (options.focus && heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
      window.scrollTo({ left: targetScroll.x, top: targetScroll.y, behavior: 'instant' });
      history.replaceState(stateWith(position()), '');
      status.textContent = `已切换到${heading?.textContent ?? '学习路线'}`;
    } catch (error) {
      if (id === navigationId && !(error instanceof DOMException && error.name === 'AbortError')) location.assign(url.href);
    } finally {
      if (id === navigationId) {
        busy = false;
        controller = undefined;
        shell!.querySelector('.eagle-listing-content')?.removeAttribute('aria-busy');
      }
    }
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || !paths.has(url.pathname) || url.search || url.hash) return;
    event.preventDefault();
    if (url.pathname === renderedPath && url.pathname === location.pathname) {
      ++navigationId; controller?.abort(); controller = undefined; busy = false;
      shell!.querySelector('.eagle-listing-content')?.removeAttribute('aria-busy');
      return;
    }
    const contentLink = Boolean(link.closest('.eagle-listing-content'));
    void navigate(url, { contentLink, focus: event.detail === 0 || contentLink });
  });
  window.addEventListener('popstate', event => {
    if (!paths.has(location.pathname)) return;
    const saved = (event.state as { xingchengLearning?: ScrollPosition } | null)?.xingchengLearning;
    const restore = saved && Number.isFinite(saved.x) && Number.isFinite(saved.y) ? saved : { x: 0, y: 0 };
    void navigate(new URL(location.href), { popstate: true, restore, focus: true });
  });
  window.addEventListener('scroll', () => {
    if (busy || scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; if (!busy) rememberScroll(); });
  }, { passive: true });
  window.addEventListener('pagehide', () => { history.scrollRestoration = previousRestoration; });
  window.addEventListener('pageshow', event => { if (event.persisted) history.scrollRestoration = 'manual'; });
}
