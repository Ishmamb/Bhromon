// Catalogue filtering stays client-side: the existing API already loads the full list.
export const FOOD_GROUP_TYPES = {
    all: ['Famous Food', 'Sweets', 'Handicrafts', 'Traditional Products', 'Clothing'],
    foods: ['Famous Food', 'Sweets'],
    products: ['Handicrafts', 'Traditional Products', 'Clothing'],
};

export const FOOD_TYPE_BN = {
    'Famous Food': 'বিখ্যাত খাবার',
    Sweets: 'মিষ্টি',
    Handicrafts: 'হস্তশিল্প',
    'Traditional Products': 'ঐতিহ্যবাহী পণ্য',
    Clothing: 'পোশাক',
};

export const DEFAULT_FOOD_FILTERS = {
    group: 'all', type: 'All', division: 'all', district: 'all',
    query: '', savedOnly: false, sort: 'default',
};

export function foodDistrictOptions(foods, districts, division = 'all', lang = 'en') {
    const byId = new Map(districts.map(d => [d.id, d]));
    const options = new Map();
    for (const food of foods) {
        const d = byId.get(food.districtId);
        if (division !== 'all' && d?.divisionId !== division) continue;
        options.set(food.districtId, {
            id: food.districtId,
            name: d?.name || food.districtName || food.districtId,
            nameBn: d?.nameBn || food.districtNameBn || '',
        });
    }
    return [...options.values()].sort((a, b) =>
        (lang === 'bn' ? a.nameBn || a.name : a.name)
            .localeCompare(lang === 'bn' ? b.nameBn || b.name : b.name, lang));
}

export function filterFoods(foods, districts, divisions, filters = DEFAULT_FOOD_FILTERS, savedIds = [], lang = 'en') {
    const { group, type, division, district, query, savedOnly, sort } = { ...DEFAULT_FOOD_FILTERS, ...filters };
    const districtById = new Map(districts.map(d => [d.id, d]));
    const divisionById = new Map(divisions.map(d => [d.id, d]));
    const saved = new Set(savedIds);
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const result = foods.filter(food => {
        const d = districtById.get(food.districtId);
        const div = divisionById.get(d?.divisionId);
        if (group !== 'all' && !FOOD_GROUP_TYPES[group]?.includes(food.type)) return false;
        if (type !== 'All' && food.type !== type) return false;
        if (division !== 'all' && d?.divisionId !== division) return false;
        if (district !== 'all' && food.districtId !== district) return false;
        if (savedOnly && !saved.has(food.id)) return false;
        const text = [food.name, food.nameBn, food.type, FOOD_TYPE_BN[food.type],
            food.districtName, food.districtNameBn, d?.name, d?.nameBn, div?.name, div?.nameBn,
            food.description, food.descriptionBn].filter(Boolean).join(' ').toLowerCase();
        return terms.every(term => text.includes(term));
    });
    const name = food => lang === 'bn' ? food.nameBn || food.name || '' : food.name || '';
    const districtName = food => {
        const d = districtById.get(food.districtId);
        return lang === 'bn' ? d?.nameBn || food.districtNameBn || d?.name || food.districtName || ''
            : d?.name || food.districtName || '';
    };
    if (sort === 'name-asc' || sort === 'name-desc') {
        const direction = sort === 'name-asc' ? 1 : -1;
        result.sort((a, b) => direction * name(a).localeCompare(name(b), lang));
    } else if (sort === 'district') {
        result.sort((a, b) => districtName(a).localeCompare(districtName(b), lang) || name(a).localeCompare(name(b), lang));
    }
    return result;
}
