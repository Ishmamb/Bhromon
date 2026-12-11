import React, { useState, useMemo } from 'react';
import { Search, MapPin } from 'lucide-react';
import { Division, District, Destination, Language } from '../types';
import { translations } from '../i18n/translations';
import { SafeImage } from '../components/SafeImage';
import { PageRoute } from '../components/Navbar';

interface ExplorePageProps {
  lang: Language;
  divisions: Division[];
  districts: District[];
  destinations: Destination[];
  initialQuery?: string;
  onNavigate: (page: PageRoute, param?: string) => void;
}

const CATEGORIES = [
  'All',
  'Beach',
  'Hill',
  'Forest',
  'Waterfall',
  'Lake',
  'Historical',
  'Religious',
  'Archaeological',
  'Village',
  'Island',
  'Wildlife',
  'Adventure',
  'Cultural',
];

export const ExplorePage: React.FC<ExplorePageProps> = ({
  lang,
  divisions,
  districts,
  destinations,
  initialQuery = '',
  onNavigate,
}) => {
  const t = translations[lang];
  const [activeTab, setActiveTab] = useState<'districts' | 'destinations'>('districts');
  const [selectedDivision, setSelectedDivision] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [query, setQuery] = useState(initialQuery);

  const divisionMap = useMemo(() => {
    const map = new Map<string, Division>();
    divisions.forEach((d) => map.set(d.id, d));
    return map;
  }, [divisions]);

  const filteredDistricts = useMemo(() => {
    return districts.filter((d) => {
      if (selectedDivision !== 'all' && d.divisionId !== selectedDivision) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          d.name.toLowerCase().includes(q) ||
          d.nameBn.includes(q) ||
          d.mainAttraction.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [districts, selectedDivision, query]);

  const filteredDestinations = useMemo(() => {
    return destinations.filter((dest) => {
      if (selectedDivision !== 'all' && dest.divisionId !== selectedDivision) return false;
      if (selectedCategory !== 'All' && dest.category !== selectedCategory) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          dest.name.toLowerCase().includes(q) ||
          dest.nameBn.includes(q) ||
          (dest.districtName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [destinations, selectedDivision, selectedCategory, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            {lang === 'bn' ? 'বাংলাদেশ ঘুরে দেখুন — ৬৪ জেলা' : 'Explore Bangladesh — 64 Districts'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse all 8 divisions, 64 districts, and {destinations.length} curated tourist destinations.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setActiveTab('districts')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'districts' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            64 Districts ({filteredDistricts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('destinations')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'destinations'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tourist Places ({filteredDestinations.length})
          </button>
        </div>
      </div>

      {/* Search & Division Filter */}
      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label="Filter districts or destinations"
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#006A4E]"
          />
        </div>

        {/* 8 Divisions Filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedDivision('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedDivision === 'all'
                ? 'bg-[#006A4E] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-[#006A4E]'
            }`}
          >
            {t.allDivisions}
          </button>
          {divisions.map((div) => (
            <button
              key={div.id}
              type="button"
              onClick={() => setSelectedDivision(div.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedDivision === div.id
                  ? 'bg-[#006A4E] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#006A4E]'
              }`}
            >
              {lang === 'bn' ? div.nameBn : div.name}
            </button>
          ))}
        </div>

        {/* Category Filter when viewing Destinations */}
        {activeTab === 'destinations' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Districts Grid */}
      {activeTab === 'districts' && (
        <>
          {filteredDistricts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
              <p className="text-sm text-slate-600">No districts match your filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredDistricts.map((dist) => {
                const div = divisionMap.get(dist.divisionId);
                return (
                  <article
                    key={dist.id}
                    onClick={() => onNavigate('district', dist.id)}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-[#006A4E] hover:shadow-md transition-all cursor-pointer flex flex-col"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                      <SafeImage
                        src={dist.imageUrl}
                        alt={dist.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-xs text-slate-500 mb-1">
                          {lang === 'bn' ? div?.nameBn : div?.name} Division
                        </div>
                        <h3 className="text-base font-bold text-slate-900">
                          {lang === 'bn' ? dist.nameBn : dist.name}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-1">
                          {lang === 'bn' ? dist.mainAttractionBn : dist.mainAttraction}
                        </p>
                      </div>
                      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100 text-xs">
                        <span className="text-slate-500 font-mono-tabular">
                          {dist.destinationCount || 0} places
                        </span>
                        <span className="font-semibold text-[#006A4E]">{t.viewGuide} →</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Destinations Grid */}
      {activeTab === 'destinations' && (
        <>
          {filteredDestinations.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
              <p className="text-sm text-slate-600">No destinations match your filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDestinations.map((dest) => (
                <article
                  key={dest.id}
                  onClick={() => onNavigate('destination', dest.id)}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-[#006A4E] hover:shadow-md transition-all cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    <SafeImage src={dest.imageUrl} alt={dest.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-xs text-slate-500 mb-1">
                        <span className="text-[#006A4E] font-medium">{dest.category}</span> ·{' '}
                        {lang === 'bn' ? dest.districtNameBn : dest.districtName}
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 mb-1.5">
                        {lang === 'bn' ? dest.nameBn : dest.name}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {lang === 'bn' ? dest.descriptionBn : dest.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 text-xs">
                      <span className="font-mono-tabular font-semibold text-slate-700">
                        Est. ৳{dest.estimatedCostBdt.toLocaleString()}
                      </span>
                      <span className="font-semibold text-[#006A4E] flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {t.viewGuide}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
