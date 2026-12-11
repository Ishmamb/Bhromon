import React, { useState } from 'react';
import { Search, MapPin, Compass, Calendar, Train, Map, Award, ArrowRight } from 'lucide-react';
import { Destination, FoodProduct, Article, Language } from '../types';
import { translations } from '../i18n/translations';
import { SafeImage } from '../components/SafeImage';
import { PageRoute } from '../components/Navbar';

interface HomePageProps {
  lang: Language;
  destinations: Destination[];
  foods: FoodProduct[];
  articles: Article[];
  onNavigate: (page: PageRoute, param?: string) => void;
  onQuickSearch: (q: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  lang,
  destinations,
  foods,
  articles,
  onNavigate,
  onQuickSearch,
}) => {
  const t = translations[lang];
  const [heroQuery, setHeroQuery] = useState('');

  const popular = destinations.filter((d) => d.isPopular).slice(0, 6);
  const hiddenGems = destinations.filter((d) => d.isHiddenGem).slice(0, 4);

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroQuery.trim()) {
      onQuickSearch(heroQuery.trim());
    } else {
      onNavigate('explore');
    }
  };

  return (
    <div className="space-y-16 pb-20">
      {/* Hero Section */}
      <section className="relative min-h-[540px] flex items-center justify-center overflow-hidden bg-slate-900">
        <SafeImage
          src="/src/assets/images/hero_bangladesh_tea_1793971874592.jpg"
          alt="Sreemangal Tea Gardens in Bangladesh"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/30" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center text-white">
          <h1
            className="font-extrabold tracking-tight leading-tight mb-4"
            style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
          >
            {t.heroHeadline}
          </h1>
          <p className="text-base sm:text-lg text-slate-200 max-w-2xl mx-auto mb-8 leading-relaxed">
            {t.heroSubtext}
          </p>

          {/* Search Box */}
          <form
            onSubmit={handleHeroSubmit}
            className="max-w-2xl mx-auto bg-white rounded-2xl p-2 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-6"
          >
            <div className="flex items-center gap-2.5 px-3 flex-1">
              <Search className="w-5 h-5 text-[#006A4E] shrink-0" />
              <input
                type="text"
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                aria-label={t.searchPrompt}
                placeholder={t.searchPlaceholder}
                className="w-full py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-[#006A4E] hover:bg-[#00553E] text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.exploreBtn}
            </button>
          </form>

          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="px-5 py-2.5 bg-[#F42A41] hover:bg-[#d91e34] text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
            >
              {t.planTripBtn}
            </button>
          </div>
        </div>
      </section>

      {/* 6 Quick-Access Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: t.quickDistricts, icon: MapPin, page: 'explore' as PageRoute, sub: '64 Districts' },
            { label: t.quickPlaces, icon: Compass, page: 'explore' as PageRoute, sub: '50+ Places' },
            { label: t.quickPlanner, icon: Calendar, page: 'planner' as PageRoute, sub: 'Smart Route' },
            { label: t.quickTrains, icon: Train, page: 'trains' as PageRoute, sub: 'BD Railway' },
            { label: t.quickMap, icon: Map, page: 'maps' as PageRoute, sub: 'Track Visits' },
            { label: t.quickQuiz, icon: Award, page: 'quiz' as PageRoute, sub: '4 Game Modes' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate(item.page)}
                className="group bg-white border border-slate-200 rounded-2xl p-5 text-left hover:border-[#006A4E] hover:shadow-md transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-[#006A4E]/10 text-[#006A4E] flex items-center justify-center mb-3 group-hover:bg-[#006A4E] group-hover:text-white transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="text-sm font-bold text-slate-900 leading-snug">{item.label}</div>
                <div className="text-xs text-slate-500 mt-1">{item.sub}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Destinations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">{t.popularDestinations}</h2>
            <p className="text-sm text-slate-600 mt-1">
              Iconic beaches, tea gardens, mangrove forests, and Mughal heritage across Bangladesh.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="text-sm font-semibold text-[#006A4E] hover:underline flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View all</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {popular.map((dest) => (
            <article
              key={dest.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-md transition-shadow flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <SafeImage
                  src={dest.imageUrl}
                  alt={dest.name}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                    <span className="font-medium text-[#006A4E]">{dest.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{lang === 'bn' ? dest.districtNameBn : dest.districtName}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    {lang === 'bn' ? dest.nameBn : dest.name}
                  </h3>
                  <p className="text-sm text-slate-600 line-clamp-2 mb-4">
                    {lang === 'bn' ? dest.descriptionBn : dest.description}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-xs font-mono-tabular font-semibold text-slate-700">
                    Est. ৳{dest.estimatedCostBdt.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('destination', dest.id)}
                    className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
                  >
                    {t.viewGuide} →
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Hidden Gems */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">{t.hiddenGems}</h2>
            <p className="text-sm text-slate-600 mt-1">
              Off-the-beaten-path waterfalls, ceramic hills, and floating markets.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {hiddenGems.map((dest) => (
            <article
              key={dest.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-md transition-shadow flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <SafeImage src={dest.imageUrl} alt={dest.name} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-500 mb-1">
                    {dest.category} · {lang === 'bn' ? dest.districtNameBn : dest.districtName}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mb-2">
                    {lang === 'bn' ? dest.nameBn : dest.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('destination', dest.id)}
                  className="text-xs font-semibold text-[#006A4E] hover:underline text-left mt-2 cursor-pointer"
                >
                  {t.viewGuide} →
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Famous Food & Local Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              What is Bangladesh Famous For?
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              GI-tagged sweets, handloom Jamdani, Bogura Doi, and regional delicacies.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('food')}
            className="text-sm font-semibold text-[#006A4E] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Explore all</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {foods.slice(0, 4).map((food) => (
            <div
              key={food.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-4 hover:border-[#006A4E] transition-colors"
            >
              <SafeImage
                src={food.imageUrl}
                      compact
                alt={food.name}
                className="w-16 h-16 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs text-[#006A4E] font-medium truncate">
                  {food.districtName} · {food.type}
                </div>
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {lang === 'bn' ? food.nameBn : food.name}
                </h3>
                {food.imageUrl.includes('photoContext=') && <p className="text-[10px] text-slate-500">{food.imageUrl.includes('photoContext=related') ? 'Related image' : 'Representative image'}</p>}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Travel Stories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Travel Stories & Guides</h2>
            <p className="text-sm text-slate-600 mt-1">
              Practical itineraries, budget tips, and cultural deep dives.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('stories')}
            className="text-sm font-semibold text-[#006A4E] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Read all</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {articles.slice(0, 3).map((art) => (
            <article
              key={art.id}
              onClick={() => onNavigate('stories')}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-md transition-shadow cursor-pointer flex flex-col"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100">
                <SafeImage src={art.coverImage} alt={art.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-500 mb-1.5">
                    {art.category} · {art.readingTime} min read
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mb-2">
                    {lang === 'bn' ? art.titleBn : art.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{art.excerpt}</p>
                </div>
                <div className="text-xs text-slate-400 mt-4">By {art.author}</div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
