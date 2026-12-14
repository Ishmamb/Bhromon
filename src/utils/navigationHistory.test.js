import test from 'node:test';
import assert from 'node:assert/strict';
import { createBrowserNavigation, routeFromLocation, routeToUrl } from './navigationHistory.js';

// Simulate the browser history API, including the popstate event and forward entries.
function fakeBrowser(path = '/') {
    const location = new URL(path, 'http://localhost:3000');
    const entries = [{ path, state: null }];
    let index = 0;
    const listeners = new Set();
    const change = next => { location.href = new URL(next, location).href; };
    const pop = () => {
        change(entries[index].path);
        for (const callback of listeners) callback({ state: entries[index].state });
    };
    return {
        location,
        history: {
            get state() { return entries[index].state; },
            get length() { return entries.length; },
            pushState(state, _unused, next) {
                entries.splice(index + 1);
                entries.push({ path: next, state });
                index += 1;
                change(next);
            },
            replaceState(state, _unused, next = location.href) {
                entries[index] = { path: next, state };
                change(next);
            },
            back() { if (index > 0) { index--; pop(); } },
            forward() { if (index + 1 < entries.length) { index++; pop(); } },
        },
        addEventListener(type, listener) { if (type === 'popstate') listeners.add(listener); },
        removeEventListener(type, listener) { if (type === 'popstate') listeners.delete(listener); },
    };
}

test('every main page has a URL and loads from that URL directly', () => {
    for (const page of ['home', 'explore', 'planner', 'maps', 'food', 'profile', 'admin']) {
        const path = page === 'home' ? '/' : '/' + page;
        assert.equal(routeToUrl(page), path);
        assert.equal(createBrowserNavigation(fakeBrowser(path)).snapshot().page, page);
    }
});

test('Back restores nested detail pages and the previous search; Forward works', () => {
    const browser = fakeBrowser();
    const navigation = createBrowserNavigation(browser);
    navigation.initialize();
    let current;
    const unsubscribe = navigation.subscribe(route => { current = route; });
    navigation.navigate('explore', '', 'Sylhet');
    navigation.navigate('district', 'dist-sylhet');
    navigation.navigate('destination', 'dest-4');
    assert.equal(browser.location.pathname, '/destination/dest-4');
    navigation.back();
    assert.equal(current.paramId, 'dist-sylhet');
    navigation.back();
    assert.equal(current.page, 'explore');
    assert.equal(current.exploreQuery, 'Sylhet');
    assert.equal(browser.location.search, '?q=Sylhet');
    browser.history.forward();
    assert.equal(current.paramId, 'dist-sylhet');
    unsubscribe();
});

test('direct district links and direct destination links survive reload', () => {
    for (const [page, id] of [['district', 'dist-dhaka'], ['destination', 'dest-1']]) {
        const browser = fakeBrowser(routeToUrl(page, id));
        const route = createBrowserNavigation(browser).initialize();
        assert.equal(route.page, page);
        assert.equal(route.paramId, id);
        assert.equal(route.canGoBack, false);
    }
});

test('Back restores the correct ID between two destinations', () => {
    const browser = fakeBrowser();
    const navigation = createBrowserNavigation(browser);
    navigation.initialize();
    navigation.navigate('destination', 'dest-1');
    navigation.navigate('destination', 'dest-2');
    navigation.back();
    assert.equal(navigation.snapshot().paramId, 'dest-1');
});

test('Repeated navigation does not add duplicate history entries', () => {
    const browser = fakeBrowser();
    const navigation = createBrowserNavigation(browser);
    navigation.initialize();
    navigation.navigate('food');
    const length = browser.history.length;
    navigation.navigate('food');
    assert.equal(browser.history.length, length);
});

test('Search query is shareable and Back restores earlier search, including Bangla', () => {
    const browser = fakeBrowser();
    const navigation = createBrowserNavigation(browser);
    navigation.initialize();
    navigation.navigate('explore', '', 'ঢাকা & খাবার');
    navigation.navigate('explore', '', 'Sylhet');
    navigation.back();
    assert.equal(navigation.snapshot().exploreQuery, 'ঢাকা & খাবার');
    assert.equal(routeFromLocation(browser.location.pathname, browser.location.search).exploreQuery, 'ঢাকা & খাবার');
});

test('Back works between regular pages and admin, and starts disabled on entry', () => {
    const browser = fakeBrowser();
    const navigation = createBrowserNavigation(browser);
    assert.equal(navigation.initialize().canGoBack, false);
    navigation.back();
    for (const page of ['planner', 'maps', 'food', 'profile', 'admin']) {
        navigation.navigate(page);
    }
    for (const page of ['profile', 'food', 'maps', 'planner', 'home']) {
        navigation.back();
        assert.equal(navigation.snapshot().page, page);
    }
    assert.equal(navigation.snapshot().canGoBack, false);
});

test('Reload preserves current route and browser history depth', () => {
    const browser = fakeBrowser();
    const navigation = createBrowserNavigation(browser);
    navigation.initialize();
    navigation.navigate('explore');
    navigation.navigate('admin');
    const afterReload = createBrowserNavigation(browser);
    assert.equal(afterReload.initialize().page, 'admin');
    assert.equal(afterReload.snapshot().canGoBack, true);
    afterReload.back();
    assert.equal(afterReload.snapshot().page, 'explore');
});

test('Trailing slashes work and unknown or malformed paths show not found', () => {
    assert.equal(routeFromLocation('/admin/').page, 'admin');
    for (const path of ['/not-a-page', '/district', '/destination/%', '/destination/a%2Fb', '/admin/other']) {
        assert.equal(routeFromLocation(path).page, 'notFound');
    }
});
