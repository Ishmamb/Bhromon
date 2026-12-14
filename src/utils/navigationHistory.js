// The URL is the source of truth. The browser History API owns the back/forward stack.
const PAGE_PATHS = Object.freeze({
    home: '/', explore: '/explore', planner: '/planner', maps: '/maps',
    food: '/food', profile: '/profile', admin: '/admin',
});
const PATH_PAGES = new Map(Object.entries(PAGE_PATHS).map(([page, path]) => [path, page]));
const DEPTH_KEY = 'banglaVoyageNavigationDepth';
const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]+$/.test(id);

export function routeFromLocation(pathname, search = '') {
    const path = pathname.replace(/\/+$/, '') || '/';
    const page = PATH_PAGES.get(path);
    if (page) {
        return {
            page, paramId: '',
            exploreQuery: page === 'explore' ? new URLSearchParams(search).get('q') || '' : '',
        };
    }
    const detail = path.match(/^\/(district|destination)\/([^/]+)$/);
    if (detail) {
        try {
            const id = decodeURIComponent(detail[2]);
            if (validId(id)) return { page: detail[1], paramId: id, exploreQuery: '' };
        } catch {
            // Malformed URI: show the same not-found state as an unknown path.
        }
    }
    return { page: 'notFound', paramId: '', exploreQuery: '' };
}

export function routeToUrl(page, paramId = '', exploreQuery = '') {
    if (page === 'district' || page === 'destination') {
        if (!validId(paramId)) throw new Error('Invalid destination or district ID');
        return `/${page}/${encodeURIComponent(paramId)}`;
    }
    if (!Object.hasOwn(PAGE_PATHS, page)) throw new Error('Unknown page');
    const path = PAGE_PATHS[page];
    return page === 'explore' && exploreQuery
        ? `${path}?${new URLSearchParams({ q: exploreQuery })}`
        : path;
}

function entryDepth(state) {
    const depth = state?.[DEPTH_KEY];
    return Number.isSafeInteger(depth) && depth >= 0 ? depth : 0;
}

export function createBrowserNavigation(browser) {
    const { history, location } = browser;
    const snapshot = () => ({
        ...routeFromLocation(location.pathname, location.search),
        canGoBack: entryDepth(history.state) > 0,
    });

    return {
        snapshot,

        initialize() {
            // Keep the existing history entry on page refresh; a direct link starts a new sequence.
            if (!Number.isSafeInteger(history.state?.[DEPTH_KEY]) || history.state[DEPTH_KEY] < 0) {
                history.replaceState({ ...history.state, [DEPTH_KEY]: 0 }, '');
            }
            return snapshot();
        },

        navigate(page, paramId, exploreQuery) {
            const url = routeToUrl(page, paramId, exploreQuery);
            const current = snapshot();
            if (current.page !== 'notFound' &&
                routeToUrl(current.page, current.paramId, current.exploreQuery) === url) return current;
            history.pushState({ [DEPTH_KEY]: entryDepth(history.state) + 1 }, '', url);
            return snapshot();
        },

        back() {
            // An in-app Back button must not send a direct-link visitor to an external site.
            if (entryDepth(history.state) > 0) history.back();
        },

        subscribe(listener) {
            const onPopState = () => listener(snapshot());
            browser.addEventListener('popstate', onPopState);
            return () => browser.removeEventListener('popstate', onPopState);
        },
    };
}
