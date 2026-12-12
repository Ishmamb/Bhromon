import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { ExplorePage } from './pages/ExplorePage.jsx';
import { DistrictDetailPage } from './pages/DistrictDetailPage.jsx';
import { DestinationDetailPage } from './pages/DestinationDetailPage.jsx';
import { TripPlannerPage } from './pages/TripPlannerPage.jsx';
import { TrainsPage } from './pages/TrainsPage.jsx';
import { MapsPage } from './pages/MapsPage.jsx';
import { FoodPage } from './pages/FoodPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { AdminPage } from './pages/AdminPage.jsx';
export default function App() {
    const [page, setPage] = useState('home');
    const [paramId, setParamId] = useState('');
    const [exploreQuery, setExploreQuery] = useState('');
    const [lang, setLang] = useState(() => {
        const saved = localStorage.getItem('bv_lang');
        return saved === 'bn' ? 'bn' : 'en';
    });
    const [divisions, setDivisions] = useState([]);
    const [districts, setDistricts] = useState([]);
    const [destinations, setDestinations] = useState([]);
    const [foods, setFoods] = useState([]);
    const [trains, setTrains] = useState([]);
    const [user, setUser] = useState(null);
    const [toast, setToast] = useState(null);
    const notify = useCallback((msg) => {
        setToast(msg);
        setTimeout(() => {
            setToast((prev) => (prev === msg ? null : prev));
        }, 3000);
    }, []);
    const loadAllData = useCallback(async () => {
        try {
            const [divRes, distRes, destRes, foodRes, trainRes, meRes] = await Promise.all([
                fetch('/api/divisions'),
                fetch('/api/districts'),
                fetch('/api/destinations'),
                fetch('/api/foods'),
                fetch('/api/trains'),
                fetch('/api/auth/me'),
            ]);
            if (divRes.ok)
                setDivisions(await divRes.json());
            if (distRes.ok)
                setDistricts(await distRes.json());
            if (destRes.ok)
                setDestinations(await destRes.json());
            if (foodRes.ok)
                setFoods(await foodRes.json());
            if (trainRes.ok)
                setTrains(await trainRes.json());
            if (meRes.ok) {
                const me = await meRes.json();
                setUser(me.user);
            }
        }
        catch {
            // ignore
        }
    }, []);
    useEffect(() => {
        loadAllData();
    }, [loadAllData]);
    const handleToggleLang = (next) => {
        setLang(next);
        localStorage.setItem('bv_lang', next);
    };
    const handleNavigate = (nextPage, param) => {
        setPage(nextPage);
        if (param !== undefined)
            setParamId(param);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const handleQuickSearch = (q) => {
        setExploreQuery(q);
        setPage('explore');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const handleToggleVisitedDistrict = async (districtId) => {
        if (!user) {
            notify('Sign in on My Journey to track visited districts.');
            return;
        }
        try {
            const res = await fetch(`/api/user/visited-districts/${districtId}`, { method: 'POST' });
            if (!res.ok)
                throw new Error('Failed to update visits');
            const data = await res.json();
            setUser(prev => prev && prev.id === user.id ? {
                ...prev, visitedDistrictIds: data.visitedDistrictIds, passportStamps: data.passportStamps
            } : prev);
            notify('Updated visited districts!');
        }
        catch {
            notify('Unable to update visited districts. Please try again.');
        }
    };
    const handleToggleSaveDestination = async (destinationId) => {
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
    const handleToggleSaveFood = async (foodId) => {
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
    return (<div className="min-h-screen flex flex-col bg-[#FAFBF9] text-[#111827]">
      <Navbar currentPage={page} onNavigate={handleNavigate} lang={lang} onToggleLang={handleToggleLang} user={user}/>

      <main className="flex-1">
        {page === 'home' && (<HomePage lang={lang} destinations={destinations} foods={foods} onNavigate={handleNavigate} onQuickSearch={handleQuickSearch}/>)}
        {page === 'explore' && (<ExplorePage lang={lang} divisions={divisions} districts={districts} destinations={destinations} initialQuery={exploreQuery} onNavigate={handleNavigate}/>)}
        {page === 'district' && (<DistrictDetailPage districtId={paramId} lang={lang} user={user} onToggleVisited={handleToggleVisitedDistrict} onNavigate={handleNavigate}/>)}
        {page === 'destination' && (<DestinationDetailPage destinationId={paramId} lang={lang} user={user} onToggleSave={handleToggleSaveDestination} onNavigate={handleNavigate}/>)}
        {page === 'planner' && (<TripPlannerPage lang={lang} districts={districts} destinations={destinations} user={user} onTripSaved={loadAllData} onNotify={notify}/>)}
        {page === 'trains' && <TrainsPage lang={lang}/>}
        {page === 'maps' && (<MapsPage lang={lang} divisions={divisions} districts={districts} destinations={destinations} user={user} onToggleVisitedDistrict={handleToggleVisitedDistrict} onNavigate={handleNavigate}/>)}
        {page === 'food' && (<FoodPage lang={lang} foods={foods} user={user} onToggleSaveFood={handleToggleSaveFood}/>)}
        {page === 'profile' && (<ProfilePage lang={lang} user={user} districts={districts} destinations={destinations} foods={foods} onAuthSuccess={(u) => {
                setUser(u);
                notify(`Welcome, ${u.name}!`);
            }} divisions={divisions} onToggleVisitedDistrict={handleToggleVisitedDistrict} onLogout={handleLogout} onNavigate={handleNavigate}/>)}
        {page === 'admin' && (<AdminPage user={user} districts={districts} destinations={destinations} foods={foods} trains={trains} onRefreshData={loadAllData}/>)}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 text-xs text-slate-500 no-print mb-14 lg:mb-0">
        <div className="page-shell flex flex-col sm:flex-row items-center justify-between gap-4">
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
          </div>
        </div>
      </footer>

      {/* Toast Notification */}
      {toast && (<div role="status" className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold">
          {toast}
        </div>)}
    </div>);
}
