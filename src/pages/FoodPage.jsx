import React, { useState, useMemo, useEffect } from 'react';
import { Heart, Search, RotateCcw } from 'lucide-react';
import { SafeImage } from '../components/SafeImage.jsx';
import { DEFAULT_FOOD_FILTERS, FOOD_GROUP_TYPES, FOOD_TYPE_BN, filterFoods, foodDistrictOptions } from '../utils/foodFilters.js';

const selectClass = 'w-full min-w-0 px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30 focus:border-[#006A4E]';

export const FoodPage = ({ lang, foods, districts = [], divisions = [], user, onToggleSaveFood }) => {
    const [filters, setFilters] = useState(DEFAULT_FOOD_FILTERS);
    const [visibleCount, setVisibleCount] = useState(24);
    const bn = lang === 'bn';
    const t = (english, bengali) => bn ? bengali : english;
    const update = (key, value) => setFilters(prev => ({
        ...prev, [key]: value,
        ...(key === 'division' ? { district: 'all' } : {}),
        ...(key === 'group' ? { type: 'All' } : {}),
    }));
    const reset = () => setFilters(DEFAULT_FOOD_FILTERS);
    const active = Object.keys(DEFAULT_FOOD_FILTERS).some(key => filters[key] !== DEFAULT_FOOD_FILTERS[key]);
    const allDistrictOptions = useMemo(() => foodDistrictOptions(foods, districts, 'all', lang), [foods, districts, lang]);
    const districtOptions = useMemo(() => foodDistrictOptions(foods, districts, filters.division, lang), [foods, districts, filters.division, lang]);
    const divisionOptions = useMemo(() => {
        const available = new Set(districts.filter(d => allDistrictOptions.some(option => option.id === d.id)).map(d => d.divisionId));
        return divisions.filter(d => available.has(d.id)).sort((a, b) =>
            (bn ? a.nameBn || a.name : a.name).localeCompare(bn ? b.nameBn || b.name : b.name, lang));
    }, [districts, divisions, allDistrictOptions, bn, lang]);
    const filtered = useMemo(() => filterFoods(foods, districts, divisions, {
        ...filters, savedOnly: Boolean(user && filters.savedOnly),
    }, user?.savedFoodIds || [], lang), [foods, districts, divisions, filters, user, lang]);
    useEffect(() => setVisibleCount(24), [filters, lang]);
    const displayTypes = FOOD_GROUP_TYPES[filters.group];
    const groups = [
        ['all', t('All items', 'সব পণ্য ও খাবার')],
        ['foods', t('Foods & sweets', 'খাবার ও মিষ্টি')],
        ['products', t('Local products', 'স্থানীয় পণ্য')],
    ];
    return (<div className="page-shell py-10 pb-24 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">
          {lang === 'bn' ? 'খাবার ও স্থানীয় পণ্য' : 'Food & Local Products'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {lang === 'bn' ? 'বাংলাদেশের স্থানীয় বিশেষ খাবার, মিষ্টি ও পণ্য ঘুরে দেখুন।' : 'Explore local specialty foods, sweets and products from across Bangladesh.'}
        </p>
      </div>

      <section aria-label={t('Catalogue filters', 'ক্যাটালগ ফিল্টার')} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('Item group', 'পণ্যের ধরন')}>
            {groups.map(([key, label]) => <button key={key} type="button" aria-pressed={filters.group === key}
              onClick={() => update('group', key)}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${filters.group === key
                ? 'bg-[#006A4E] text-white' : 'bg-slate-50 border border-slate-200 text-slate-700 hover:border-[#006A4E]'}`}>{label}</button>)}
          </div>
          {active && <button type="button" onClick={reset} className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-[#006A4E] cursor-pointer hover:bg-emerald-50">
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true"/>{t('Clear filters', 'ফিল্টার মুছুন')}
          </button>}
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true"/>
          <input type="search" aria-label={t('Search catalogue', 'ক্যাটালগে খুঁজুন')} value={filters.query} onChange={e => update('query', e.target.value)}
            placeholder={t('Search food, product, district or division…', 'খাবার, পণ্য, জেলা বা বিভাগ খুঁজুন…')}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#006A4E]/30 focus:border-[#006A4E]"/>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="min-w-0 space-y-1.5">
            <span className="block text-xs font-semibold text-slate-600">{t('Division', 'বিভাগ')}</span>
            <select value={filters.division} onChange={e => update('division', e.target.value)} className={selectClass}>
              <option value="all">{t('All divisions', 'সব বিভাগ')}</option>
              {divisionOptions.map(d => <option key={d.id} value={d.id}>{bn ? d.nameBn || d.name : d.name}</option>)}
            </select>
          </label>
          <label className="min-w-0 space-y-1.5">
            <span className="block text-xs font-semibold text-slate-600">{t('District', 'জেলা')}</span>
            <select value={filters.district} onChange={e => update('district', e.target.value)} className={selectClass}>
              <option value="all">{t('All districts', 'সব জেলা')}</option>
              {districtOptions.map(d => <option key={d.id} value={d.id}>{bn ? d.nameBn || d.name : d.name}</option>)}
            </select>
          </label>
          <label className="min-w-0 space-y-1.5">
            <span className="block text-xs font-semibold text-slate-600">{t('Category', 'শ্রেণি')}</span>
            <select value={filters.type} onChange={e => update('type', e.target.value)} className={selectClass}>
              <option value="All">{t('All categories', 'সব শ্রেণি')}</option>
              {displayTypes.map(type => <option key={type} value={type}>{bn ? FOOD_TYPE_BN[type] : type}</option>)}
            </select>
          </label>
          <label className="min-w-0 space-y-1.5">
            <span className="block text-xs font-semibold text-slate-600">{t('Sort by', 'সাজান')}</span>
            <select value={filters.sort} onChange={e => update('sort', e.target.value)} className={selectClass}>
              <option value="default">{t('Default order', 'ডিফল্ট ক্রম')}</option>
              <option value="name-asc">{t('Name: A–Z', 'নাম: বর্ণানুক্রমে')}</option>
              <option value="name-desc">{t('Name: Z–A', 'নাম: বিপরীত ক্রমে')}</option>
              <option value="district">{t('District name', 'জেলার নাম')}</option>
            </select>
          </label>
        </div>
        {user && <label className="inline-flex items-center gap-2 text-sm text-slate-700 font-medium cursor-pointer">
          <input type="checkbox" checked={filters.savedOnly} onChange={e => update('savedOnly', e.target.checked)} className="w-4 h-4 accent-[#006A4E]"/>
          <Heart className="w-4 h-4 text-slate-500" aria-hidden="true"/>{t('Saved items only', 'শুধু সংরক্ষিত পণ্য ও খাবার')}
        </label>}
      </section>

      <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
        <span role="status" aria-live="polite">{t(`${filtered.length} of ${foods.length} items · ${new Set(filtered.map(f => f.districtId)).size} districts`, `${filtered.length} / ${foods.length} পণ্য ও খাবার · ${new Set(filtered.map(f => f.districtId)).size} জেলা`)}</span>
        <a href="/public/food-photo-credits.html" target="_blank" rel="noreferrer" className="underline hover:text-[#006A4E]">{t('Food photo credits', 'ছবির উৎস')}</a>
      </div>
      {filtered.length === 0 && <div className="p-8 text-center text-sm text-slate-500 rounded-2xl border bg-white space-y-3">
        <p>{t('No items match your filters.', 'আপনার ফিল্টার অনুযায়ী কোনো পণ্য বা খাবার পাওয়া যায়নি।')}</p>
        {active && <button type="button" onClick={reset} className="text-sm text-[#006A4E] font-semibold underline cursor-pointer">{t('Clear filters', 'ফিল্টার মুছুন')}</button>}
      </div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.slice(0, visibleCount).map((food) => {
            const isSaved = user?.savedFoodIds?.includes(food.id) || false;
            return (<article key={food.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between">
              <div>
                <div className="aspect-[16/10] bg-slate-100">
                  <SafeImage src={food.imageUrl} alt={food.name} className="w-full h-full object-cover"/>
                </div>
                <div className="p-5">
                  <div className="text-xs text-[#006A4E] font-semibold mb-1">
                    {bn ? food.districtNameBn || food.districtName : food.districtName} · {bn ? FOOD_TYPE_BN[food.type] || food.type : food.type}
                  </div>
                  {food.recognition === 'Specialty' && <span className="inline-flex mb-2 rounded-full px-2 py-0.5 text-[10px] font-medium bg-emerald-50 text-emerald-800">
                    {lang === 'bn' ? 'স্থানীয় বিশেষত্ব' : 'Local specialty'}
                  </span>}
                  <h3 className="text-lg font-bold text-slate-900">
                    {bn ? food.nameBn || food.name : food.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{bn ? food.descriptionBn || food.description : food.description}</p>
                  {food.catalogId && <a href={`/public/food-photo-credits.html#${food.id}`} target="_blank" rel="noreferrer" className="inline-block text-[10px] text-slate-500 underline mt-2">Photo source</a>}
                </div>
              </div>
              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">{food.districtNameBn}</span>
                <button type="button" onClick={() => onToggleSaveFood(food.id)} className={`text-xs font-semibold flex items-center gap-1 cursor-pointer ${isSaved ? 'text-[#F42A41]' : 'text-slate-500 hover:text-[#F42A41]'}`}>
                  <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`}/>
                  <span>{isSaved ? t('Saved', 'সংরক্ষিত') : t('Save', 'সংরক্ষণ')}</span>
                </button>
              </div>
            </article>);
        })}
      </div>
      {visibleCount < filtered.length && <div className="text-center">
        <button type="button" className="px-6 py-2.5 bg-[#006A4E] hover:bg-[#00553E] text-white font-semibold text-sm rounded-xl" onClick={() => setVisibleCount(v => v + 24)}>
          {t('Load more', 'আরও দেখুন')} ({Math.min(visibleCount, filtered.length)} / {filtered.length})
        </button>
      </div>}
    </div>);
};
