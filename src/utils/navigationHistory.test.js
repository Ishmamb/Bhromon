import test from 'node:test';
import assert from 'node:assert/strict';
import { createNavigationHistory, navigateTo, goBack } from './navigationHistory.js';

test('Back restores nested detail pages and the previous home search', () => {
    let history = createNavigationHistory();
    history = navigateTo(history, 'explore', '', 'Sylhet');
    history = navigateTo(history, 'district', 'sylhet');
    history = navigateTo(history, 'destination', 'ratargul');
    history = goBack(history);
    assert.deepEqual(history.at(-1), { page: 'district', paramId: 'sylhet', exploreQuery: 'Sylhet' });
    history = goBack(history);
    assert.deepEqual(history.at(-1), { page: 'explore', paramId: '', exploreQuery: 'Sylhet' });
    history = goBack(history);
    assert.deepEqual(history, createNavigationHistory());
});

test('Back restores the correct ID when switching between details', () => {
    let history = navigateTo(createNavigationHistory(), 'district', 'dhaka');
    history = navigateTo(history, 'district', 'rajshahi');
    assert.equal(goBack(history).at(-1).paramId, 'dhaka');
});

test('Repeated navigation to the same route does not create duplicate history', () => {
    const history = navigateTo(createNavigationHistory(), 'food');
    assert.equal(navigateTo(history, 'food'), history);
});

test('Back restores an earlier search when searching Explore twice', () => {
    let history = navigateTo(createNavigationHistory(), 'explore', '', 'Dhaka');
    history = navigateTo(history, 'explore', '', 'Sylhet');
    assert.equal(goBack(history).at(-1).exploreQuery, 'Dhaka');
});

test('Back works between regular pages and the admin dashboard', () => {
    let history = createNavigationHistory();
    for (const page of ['planner', 'maps', 'food', 'profile', 'admin']) {
        history = navigateTo(history, page);
    }
    for (const page of ['profile', 'food', 'maps', 'planner', 'home']) {
        history = goBack(history);
        assert.equal(history.at(-1).page, page);
        assert.equal(history.at(-1).paramId, '');
    }
});

test('Back at the first route is a no-op', () => {
    const history = createNavigationHistory();
    assert.equal(goBack(history), history);
});
