import React, { useState, useEffect } from 'react';
import { Search, Compass, Map, Train, Utensils, User as UserIcon, X, Globe, Award, BookOpen, Shield } from 'lucide-react';
import { Language, User } from '../types';
import { translations } from '../i18n/translations';

export type PageRoute =
  | 'home'
  | 'explore'
  | 'district'
  | 'destination'
  | 'planner'
  | 'trains'
  | 'maps'
  | 'food'
  | 'quiz'
  | 'stories'
  | 'about'
  | 'profile'
  | 'admin';

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute, param?: string) => void;
  lang: Language;
  onToggleLang: (lang: Language) => void;
  user: User | null;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  lang,
  onToggleLang,
  user,
}) => {
  const t = translations[lang];
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{
    districts: Array<{ id: string; name: string; nameBn: string }>;
    destinations: Array<{ id: string; name: string; nameBn: string; category: string }>;
    foods: Array<{ id: string; name: string; nameBn: string }>;
    trains: Array<{ id: string; name: string; fromStation: string; toStation: string }>;
    articles: Array<{ id: string; title: string; titleBn: string }>;
  } | null>(null);

  useEffect(() => {
    if (!searchOpen || !searchQuery.trim()) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery.trim())}`);
        if (res.ok) {
          setSearchResults(await res.json());
        }
      } catch {
        // ignore
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-xl font-extrabold tracking-tight text-[#006A4E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.brand}
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className={`hover:text-[#006A4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'explore' || currentPage === 'district' ? 'text-[#006A4E] font-semibold' : ''
              }`}
            >
              {t.navExplore}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className={`hover:text-[#006A4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'planner' ? 'text-[#006A4E] font-semibold' : ''
              }`}
            >
              {t.navPlanner}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('trains')}
              className={`hover:text-[#006A4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'trains' ? 'text-[#006A4E] font-semibold' : ''
              }`}
            >
              {t.navTrains}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('maps')}
              className={`hover:text-[#006A4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'maps' ? 'text-[#006A4E] font-semibold' : ''
              }`}
            >
              {t.navMaps}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('food')}
              className={`hover:text-[#006A4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'food' ? 'text-[#006A4E] font-semibold' : ''
              }`}
            >
              {t.navFood}
            </button>
          </nav>

          {/* Zone 3: 1 primary action + compact utility triggers */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Global Search"
              className="p-2 text-slate-600 hover:text-[#006A4E] rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onToggleLang(lang === 'en' ? 'bn' : 'en')}
              aria-label="Switch Language"
              className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg hover:border-[#006A4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'en' ? 'বাংলা | EN' : 'EN | বাংলা'}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#006A4E] rounded-lg hover:bg-[#00553E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? user.name.split(' ')[0] : t.login}
            </button>
          </div>
        </div>
      </header>

      {/* Secondary Sub-nav for Quiz, Stories, About, Admin */}
      <div className="bg-slate-50 border-b border-slate-200/80 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-10 flex items-center justify-between text-xs text-slate-600 overflow-x-auto">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className={`flex items-center gap-1.5 hover:text-[#006A4E] whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'quiz' ? 'text-[#006A4E] font-semibold' : ''
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>{t.navQuiz}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('stories')}
              className={`flex items-center gap-1.5 hover:text-[#006A4E] whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'stories' ? 'text-[#006A4E] font-semibold' : ''
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{t.navStories}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className={`flex items-center gap-1.5 hover:text-[#006A4E] whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'about' ? 'text-[#006A4E] font-semibold' : ''
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t.navAbout}</span>
            </button>
            {user?.role === 'ADMIN' && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`flex items-center gap-1.5 text-[#F42A41] font-semibold whitespace-nowrap shrink-0 cursor-pointer`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{t.navAdmin}</span>
              </button>
            )}
          </div>
          <span className="hidden sm:inline text-slate-400 whitespace-nowrap">{t.tagline}</span>
        </div>
      </div>

      {/* Mobile Bottom Navigation (Compact, <= 15% viewport height) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 flex items-center justify-around h-14 px-2 no-print"
      >
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`flex flex-col items-center justify-center text-[11px] font-medium ${
            currentPage === 'home' ? 'text-[#006A4E]' : 'text-slate-500'
          }`}
        >
          <Compass className="w-4 h-4 mb-0.5" />
          <span>{t.navHome}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className={`flex flex-col items-center justify-center text-[11px] font-medium ${
            currentPage === 'explore' ? 'text-[#006A4E]' : 'text-slate-500'
          }`}
        >
          <Map className="w-4 h-4 mb-0.5" />
          <span>{t.navExplore}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('planner')}
          className={`flex flex-col items-center justify-center text-[11px] font-medium ${
            currentPage === 'planner' ? 'text-[#006A4E]' : 'text-slate-500'
          }`}
        >
          <Train className="w-4 h-4 mb-0.5" />
          <span>{t.navPlanner}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('food')}
          className={`flex flex-col items-center justify-center text-[11px] font-medium ${
            currentPage === 'food' ? 'text-[#006A4E]' : 'text-slate-500'
          }`}
        >
          <Utensils className="w-4 h-4 mb-0.5" />
          <span>{t.navFood}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className={`flex flex-col items-center justify-center text-[11px] font-medium ${
            currentPage === 'profile' ? 'text-[#006A4E]' : 'text-slate-500'
          }`}
        >
          <UserIcon className="w-4 h-4 mb-0.5" />
          <span>{t.navProfile}</span>
        </button>
      </nav>

      {/* Global Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-start justify-center pt-20 px-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200">
              <Search className="w-5 h-5 text-[#006A4E]" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-4 space-y-4">
              {!searchQuery.trim() && (
                <p className="text-xs text-slate-500 text-center py-6">
                  Try searching for "Sylhet", "Cox’s Bazar", "Roshmalai", or "Suborna Express"...
                </p>
              )}

              {searchResults && (
                <>
                  {searchResults.districts.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-400 mb-2">Districts</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {searchResults.districts.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              onNavigate('district', d.id);
                            }}
                            className="text-left px-3 py-2 rounded-lg hover:bg-emerald-50 text-sm font-medium text-slate-800"
                          >
                            {lang === 'bn' ? d.nameBn : d.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.destinations.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-400 mb-2">Destinations</h4>
                      <div className="space-y-1">
                        {searchResults.destinations.map((dest) => (
                          <button
                            key={dest.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              onNavigate('destination', dest.id);
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-emerald-50 flex items-center justify-between text-sm"
                          >
                            <span className="font-medium text-slate-800">
                              {lang === 'bn' ? dest.nameBn : dest.name}
                            </span>
                            <span className="text-xs text-slate-500">{dest.category}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.foods.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-400 mb-2">Food & Products</h4>
                      <div className="space-y-1">
                        {searchResults.foods.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              onNavigate('food');
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-emerald-50 text-sm font-medium text-slate-800"
                          >
                            {lang === 'bn' ? f.nameBn : f.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.trains.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-400 mb-2">Trains</h4>
                      <div className="space-y-1">
                        {searchResults.trains.map((tr) => (
                          <button
                            key={tr.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              onNavigate('trains');
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-emerald-50 text-sm text-slate-800"
                          >
                            <span className="font-medium">{tr.name}</span> · {tr.fromStation} → {tr.toStation}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
