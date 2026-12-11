import React, { useState, useEffect, useCallback } from 'react';
import { Navbar, PageRoute } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { DistrictDetailPage } from './pages/DistrictDetailPage';
import { DestinationDetailPage } from './pages/DestinationDetailPage';
import { TripPlannerPage } from './pages/TripPlannerPage';
import { TrainsPage } from './pages/TrainsPage';
import { MapsPage } from './pages/MapsPage';
import { FoodPage } from './pages/FoodPage';
import { QuizPage } from './pages/QuizPage';
import { ArticlesPage } from './pages/ArticlesPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';
import { AboutPage } from './pages/AboutPage';
import {
  Division,
  District,
  Destination,
  FoodProduct,
  Train,
  Article,
  User,
  Language,
} from './types';

export default function App() {
  const [page, setPage] = useState<PageRoute>('home');
  const [paramId, setParamId] = useState<string>('');
  const [exploreQuery, setExploreQuery] = useState<string>('');
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('bv_lang');
    return saved === 'bn' ? 'bn' : 'en';
  });

  const [divisions, setDivisions] = useState<Division[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [foods, setFoods] = useState<FoodProduct[]>([]);
  const [trains, setTrains] = useState<Train[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const loadAllData = useCallback(async () => {
    try {
      const [divRes, distRes, destRes, foodRes, trainRes, artRes, meRes] = await Promise.all([
        fetch('/api/divisions'),
        fetch('/api/districts'),
        fetch('/api/destinations'),
        fetch('/api/foods'),
        fetch('/api/trains'),
        fetch('/api/articles'),
        fetch('/api/auth/me'),
      ]);
      if (divRes.ok) setDivisions(await divRes.json());
      if (distRes.ok) setDistricts(await distRes.json());
      if (destRes.ok) setDestinations(await destRes.json());
      if (foodRes.ok) setFoods(await foodRes.json());
      if (trainRes.ok) setTrains(await trainRes.json());
      if (artRes.ok) setArticles(await artRes.json());
      if (meRes.ok) {
        const me = await meRes.json();
        setUser(me.user);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const handleToggleLang = (next: Language) => {
    setLang(next);
    localStorage.setItem('bv_lang', next);
  };

  const handleNavigate = (nextPage: PageRoute, param?: string) => {
    setPage(nextPage);
    if (param !== undefined) setParamId(param);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickSearch = (q: string) => {
    setExploreQuery(q);
    setPage('explore');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleVisitedDistrict = async (districtId: string) => {
    if (!user) {
      notify('Sign in on My Journey to track visited districts.');
      return;
    }
    try {
      const res = await fetch(`/api/user/visited-districts/${districtId}`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to update visits');
      const data = await res.json();
      setUser(prev => prev && prev.id === user.id ? {
        ...prev, visitedDistrictIds: data.visitedDistrictIds, passportStamps: data.passportStamps
      } : prev);
      notify('Updated visited districts!');
    } catch {
      notify('Unable to update visited districts. Please try again.');
    }
  };

  const handleToggleSaveDestination = async (destinationId: string) => {
    if (!user) {
      notify('Sign in on My Journey to save places.');
      return;
    }
    const res = await fetch(`/api/user/saved-destinations/${destinationId}`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setUser((prev) => (prev ? { ...prev, savedDestinationIds: data.savedDestinationIds } : null));
      notify('Updated saved places!');
    }
  };

  const handleToggleSaveFood = async (foodId: string) => {
    if (!user) {
      notify('Sign in on My Journey to save favorite foods.');
      return;
    }
    const res = await fetch(`/api/user/saved-foods/${foodId}`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setUser((prev) => (prev ? { ...prev, savedFoodIds: data.savedFoodIds } : null));
      notify('Updated saved foods!');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    notify('Signed out');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF9] text-[#111827]">
      <Navbar
        currentPage={page}
        onNavigate={handleNavigate}
        lang={lang}
        onToggleLang={handleToggleLang}
        user={user}
      />

      <main className="flex-1">
        {page === 'home' && (
          <HomePage
            lang={lang}
            destinations={destinations}
            foods={foods}
            articles={articles}
            onNavigate={handleNavigate}
            onQuickSearch={handleQuickSearch}
          />
        )}
        {page === 'explore' && (
          <ExplorePage
            lang={lang}
            divisions={divisions}
            districts={districts}
            destinations={destinations}
            initialQuery={exploreQuery}
            onNavigate={handleNavigate}
          />
        )}
        {page === 'district' && (
          <DistrictDetailPage
            districtId={paramId}
            lang={lang}
            user={user}
            onToggleVisited={handleToggleVisitedDistrict}
            onNavigate={handleNavigate}
          />
        )}
        {page === 'destination' && (
          <DestinationDetailPage
            destinationId={paramId}
            lang={lang}
            user={user}
            onToggleSave={handleToggleSaveDestination}
            onNavigate={handleNavigate}
          />
        )}
        {page === 'planner' && (
          <TripPlannerPage
            lang={lang}
            districts={districts}
            destinations={destinations}
            user={user}
            onTripSaved={loadAllData}
            onNotify={notify}
          />
        )}
        {page === 'trains' && <TrainsPage lang={lang} />}
        {page === 'maps' && (
          <MapsPage
            lang={lang}
            divisions={divisions}
            districts={districts}
            destinations={destinations}
            user={user}
            onToggleVisitedDistrict={handleToggleVisitedDistrict}
            onNavigate={handleNavigate}
          />
        )}
        {page === 'food' && (
          <FoodPage
            lang={lang}
            foods={foods}
            user={user}
            onToggleSaveFood={handleToggleSaveFood}
          />
        )}
        {page === 'quiz' && <QuizPage lang={lang} user={user} />}
        {page === 'stories' && <ArticlesPage lang={lang} articles={articles} />}
        {page === 'about' && <AboutPage lang={lang} onNavigate={handleNavigate} />}
        {page === 'profile' && (
          <ProfilePage
            lang={lang}
            user={user}
            districts={districts}
            destinations={destinations}
            foods={foods}
            onAuthSuccess={(u) => {
              setUser(u);
              notify(`Welcome, ${u.name}!`);
            }}
            divisions={divisions}
            onToggleVisitedDistrict={handleToggleVisitedDistrict}
            onLogout={handleLogout}
            onNavigate={handleNavigate}
          />
        )}
        {page === 'admin' && (
          <AdminPage
            user={user}
            districts={districts}
            destinations={destinations}
            foods={foods}
            trains={trains}
            articles={articles}
            onRefreshData={loadAllData}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 px-4 sm:px-6 text-xs text-slate-500 no-print mb-14 lg:mb-0">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="font-bold text-slate-900">
            BanglaVoyage — Discover Bangladesh. Plan Your Journey.
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <button type="button" onClick={() => handleNavigate('explore')} className="hover:text-[#006A4E] cursor-pointer">
              64 Districts
            </button>
            <button type="button" onClick={() => handleNavigate('planner')} className="hover:text-[#006A4E] cursor-pointer">
              Trip Planner
            </button>
            <button type="button" onClick={() => handleNavigate('trains')} className="hover:text-[#006A4E] cursor-pointer">
              Trains
            </button>
            <a href="/public/photo-credits.html" target="_blank" rel="noreferrer" className="hover:text-[#006A4E]">Photo credits</a>
            <button type="button" onClick={() => handleNavigate('about')} className="hover:text-[#006A4E] cursor-pointer">
              About
            </button>
          </div>
        </div>
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
