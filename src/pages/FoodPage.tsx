import React, { useState, useMemo, useEffect } from 'react';
import { Heart, Search } from 'lucide-react';
import { FoodProduct, Language, User } from '../types';
import { SafeImage } from '../components/SafeImage';

interface FoodPageProps {
  lang: Language;
  foods: FoodProduct[];
  user: User | null;
  onToggleSaveFood: (foodId: string) => void;
}

const FOOD_TYPES = [
  'All',
  'Famous Food',
  'Sweets',
  'Fruits',
  'Handicrafts',
  'Traditional Products',
  'Clothing',
];

export const FoodPage: React.FC<FoodPageProps> = ({ lang, foods, user, onToggleSaveFood }) => {
  const [selectedType, setSelectedType] = useState('All');
  const [query, setQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('all');
  const [visibleCount, setVisibleCount] = useState(24);
  const districtOptions = useMemo(() => Array.from(new Map(
    foods.map(f => [f.districtId, {id: f.districtId, name: f.districtName || f.districtId, nameBn: f.districtNameBn}])
  ).values()).sort((a,b) => a.name.localeCompare(b.name)), [foods]);
  useEffect(() => setVisibleCount(24), [selectedType, selectedDistrict, query]);

  const filtered = useMemo(() => {
    return foods.filter((f) => {
      if (selectedType !== 'All' && f.type !== selectedType) return false;
      if (selectedDistrict !== 'all' && f.districtId !== selectedDistrict) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          f.name.toLowerCase().includes(q) ||
          f.nameBn.includes(q) ||
          (f.districtName || '').toLowerCase().includes(q) ||
          (f.districtNameBn || '').includes(q)
        );
      }
      return true;
    });
  }, [foods, selectedType, selectedDistrict, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">
          {lang === 'bn' ? 'কোন জেলা কিসের জন্য বিখ্যাত?' : 'What is This District Famous For?'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Explore foods, sweets, seasonal fruits and local products across all 64 districts. Regional examples are labeled separately from specialties.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative max-w-sm w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search food, fruit, product, or district..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm"
          />
        </div>

        <select aria-label="Filter by district" value={selectedDistrict}
          onChange={e => setSelectedDistrict(e.target.value)}
          className="w-full sm:max-w-xs px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm">
          <option value="all">{lang === 'bn' ? 'সব জেলা' : 'All districts'}</option>
          {districtOptions.map(d => <option key={d.id} value={d.id}>{lang === 'bn' ? d.nameBn || d.name : d.name}</option>)}
        </select>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FOOD_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedType(type)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                selectedType === type
                  ? 'bg-[#006A4E] text-white'
                  : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
        <span>{filtered.length} results · {districtOptions.length} districts in catalogue</span>
        <a href="/public/food-photo-credits.html" target="_blank" rel="noreferrer" className="underline hover:text-[#006A4E]">Food photo credits</a>
      </div>
      {filtered.length === 0 && <div className="p-10 text-center text-sm text-slate-500 rounded-2xl border bg-white">No items match your search.</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.slice(0, visibleCount).map((food) => {
          const isSaved = user?.savedFoodIds.includes(food.id) || false;
          return (
            <article
              key={food.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[16/10] bg-slate-100">
                  <SafeImage src={food.imageUrl} alt={food.name} className="w-full h-full object-cover" />
                </div>
                <div className="p-5">
                  <div className="text-xs text-[#006A4E] font-semibold mb-1">
                    {food.districtName} · {food.type}
                  </div>
                  {food.recognition && <span className={`inline-flex mb-2 rounded-full px-2 py-0.5 text-[10px] font-medium ${food.recognition === 'Specialty' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                    {food.recognition === 'Specialty' ? (lang === 'bn' ? 'স্থানীয় বিশেষত্ব' : 'Local specialty') : (lang === 'bn' ? 'আঞ্চলিক উদাহরণ' : 'Regional example')}
                  </span>}
                  <h3 className="text-lg font-bold text-slate-900">
                    {lang === 'bn' ? food.nameBn : food.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{food.description}</p>
                  {food.catalogId && <a href={`/public/food-photo-credits.html#${food.id}`} target="_blank" rel="noreferrer" className="inline-block text-[10px] text-slate-500 underline mt-2">Photo source</a>}
                </div>
              </div>
              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">{food.districtNameBn}</span>
                <button
                  type="button"
                  onClick={() => onToggleSaveFood(food.id)}
                  className={`text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                    isSaved ? 'text-[#F42A41]' : 'text-slate-500 hover:text-[#F42A41]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {visibleCount < filtered.length && <div className="text-center">
        <button type="button" className="px-6 py-2.5 bg-[#006A4E] hover:bg-[#00553E] text-white font-semibold text-sm rounded-xl" onClick={() => setVisibleCount(v => v + 24)}>
          Load more ({Math.min(visibleCount, filtered.length)} of {filtered.length})
        </button>
      </div>}
    </div>
  );
};
