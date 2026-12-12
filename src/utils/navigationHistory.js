// App navigation is kept as a stack so Back restores the previous route,
// including its detail ID and any search passed from the home page.
export function createNavigationHistory() {
    return [{ page: 'home', paramId: '', exploreQuery: '' }];
}

export function navigateTo(history, page, paramId = '', exploreQuery) {
    const current = history.at(-1);
    const next = {
        page,
        paramId: page === 'district' || page === 'destination' ? paramId : '',
        exploreQuery: exploreQuery ?? current.exploreQuery,
    };
    if (current.page === next.page &&
        current.paramId === next.paramId &&
        current.exploreQuery === next.exploreQuery) {
        return history;
    }
    return [...history, next];
}

export function goBack(history) {
    return history.length > 1 ? history.slice(0, -1) : history;
}
