import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft } from 'lucide-react';
import { translations } from './i18n/translations.js';
import { createBrowserNavigation } from './utils/navigationHistory.js';
import { Navbar } from './components/Navbar.jsx';
import { SiteFooter } from './components/SiteFooter.jsx';
import { GhurAiAssistant } from './components/landing/GhurAiAssistant.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { ExplorePage } from './pages/ExplorePage.jsx';
import { DistrictDetailPage } from './pages/DistrictDetailPage.jsx';
import { DestinationDetailPage } from './pages/DestinationDetailPage.jsx';
import { TripPlannerPage } from './pages/TripPlannerPage.jsx';
import { MapsPage } from './pages/MapsPage.jsx';
import { FoodPage } from './pages/FoodPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
const AdminPage = React.lazy(() => import('./pages/AdminPage.jsx').then(module => ({ default: module.AdminPage })));
export default function App() {
    const [navigation] = useState(() => createBrowserNavigation(window));
    const [{ page, paramId, exploreQuery, canGoBack }, setRoute] = useState(navigation.snapshot);
    const [lang, setLang] = useState(() => {
        const saved = localStorage.getItem('bv_lang');
        return saved === 'bn' ? 'bn' : 'en';
    });
    /*
     * The document language drives the `:lang(bn)` rules in index.css — the
     * Bengali font stack, the looser leading and the heading overrides all
     * hang off it. Without this the whole Bengali type treatment never
     * applies, and screen readers announce Bengali copy with an English voice.
     */
    useEffect(() => {
        document.documentElement.lang = lang;
    }, [lang]);
    const [divisions, setDivisions] = useState([]);
    const [districts, setDistricts] = useState([]);
    const [destinations, setDestinations] = useState([]);
    const [foods, setFoods] = useState([]);
    const [user, setUser] = useState(null);
    const [loadingSession, setLoadingSession] = useState(true);
    const [toast, setToast] = useState(null);
    const notify = useCallback((msg) => {
        setToast(msg);
        setTimeout(() => {
            setToast((prev) => (prev === msg ? null : prev));
        }, 3000);
    }, []);
    const loadAllData = useCallback(async () => {
        try {
            const [divRes, distRes, destRes, foodRes, meRes] = await Promise.all([
                fetch('/api/divisions'),
                fetch('/api/districts'),
                fetch('/api/destinations'),
                fetch('/api/foods'),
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
            if (meRes.ok) {
                const me = await meRes.json();
                setUser(me.user);
            }
        }
        catch {
            // ignore
        }
        finally {
            setLoadingSession(false);
        }
    }, []);
    useEffect(() => {
        loadAllData();
    }, [loadAllData]);
    useEffect(() => {
        setRoute(navigation.initialize());
        return navigation.subscribe(next => {
            setRoute(next);
            window.scrollTo({ top: 0, behavior: 'auto' });
        });
    }, [navigation]);
    const handleToggleLang = (next) => {
        setLang(next);
        localStorage.setItem('bv_lang', next);
    };
    const handleNavigate = (nextPage, param) => {
        setRoute(navigation.navigate(nextPage, param));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const handleQuickSearch = (q) => {
        setRoute(navigation.navigate('explore', '', q));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const handleBack = () => {
        navigation.back();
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
      <Navbar currentPage={page} onNavigate={handleNavigate} lang={lang} onToggleLang={handleToggleLang} user={user} overlay/>

      {/* The admin bar is fixed directly beneath the header, so it no longer
          takes up flow space. Reserve that height here so page content is
          never hidden underneath it. */}
      {user?.role === 'ADMIN' && <div aria-hidden="true" className="no-print h-[49px] lg:h-[49px]" />}

      <main className="flex-1">
        {page !== 'home' && canGoBack && (
          <div className="page-shell pt-5 -mb-3 no-print">
            <button type="button" onClick={handleBack} className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:border-[#006A4E] hover:text-[#006A4E] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006A4E]">
              <ArrowLeft className="w-4 h-4" aria-hidden="true"/>
              {translations[lang].back}
            </button>
          </div>
        )}
        {page === 'notFound' && (<div className="page-shell py-16 text-center">
          <h1 className="text-2xl font-bold">{lang === 'bn' ? 'পৃষ্ঠা পাওয়া যায়নি' : 'Page not found'}</h1>
          <button type="button" onClick={() => handleNavigate('home')} className="mt-4 px-4 py-2 rounded-xl text-white bg-[#006A4E]">
            {lang === 'bn' ? 'প্রথম পাতায় ফিরে যান' : 'Return to home'}
          </button>
        </div>)}
        {page === 'home' && (<HomePage lang={lang} destinations={destinations} districts={districts} foods={foods} onNavigate={handleNavigate} onQuickSearch={handleQuickSearch}/>)}
        {page === 'explore' && (<ExplorePage key={exploreQuery} lang={lang} divisions={divisions} districts={districts} destinations={destinations} initialQuery={exploreQuery} onNavigate={handleNavigate}/>)}
        {page === 'district' && (<DistrictDetailPage districtId={paramId} lang={lang} user={user} onToggleVisited={handleToggleVisitedDistrict} onNavigate={handleNavigate}/>)}
        {page === 'destination' && (<DestinationDetailPage destinationId={paramId} lang={lang} user={user} onToggleSave={handleToggleSaveDestination} onNavigate={handleNavigate}/>)}
        {page === 'planner' && (<TripPlannerPage lang={lang} divisions={divisions} districts={districts} destinations={destinations} user={user} onTripSaved={loadAllData} onNotify={notify}/>)}
        {page === 'maps' && (<MapsPage lang={lang} divisions={divisions} districts={districts} destinations={destinations} user={user} onToggleVisitedDistrict={handleToggleVisitedDistrict} onNavigate={handleNavigate}/>)}
        {page === 'food' && (<FoodPage lang={lang} foods={foods} districts={districts} divisions={divisions} user={user} onToggleSaveFood={handleToggleSaveFood}/>)}
        {page === 'profile' && (<ProfilePage lang={lang} user={user} districts={districts} destinations={destinations} foods={foods} onAuthSuccess={(u) => {
                setUser(u);
                notify(`Welcome, ${u.name}!`);
                if (u.role === 'ADMIN') handleNavigate('admin');
            }} divisions={divisions} onToggleVisitedDistrict={handleToggleVisitedDistrict} onLogout={handleLogout} onNavigate={handleNavigate}/>)}
        {page === 'admin' && (loadingSession ? <div className="page-shell py-12 text-sm text-slate-500">Loading session…</div> : <React.Suspense fallback={<div className="page-shell py-12 text-sm text-slate-500">Loading admin dashboard…</div>}><AdminPage user={user} districts={districts} onRefreshData={loadAllData}/></React.Suspense>)}
      </main>

      <SiteFooter lang={lang} onNavigate={handleNavigate}/>

      {/* GhurAi travel assistant — available on every page. */}
      <GhurAiAssistant lang={lang} t={translations[lang]}/>

      {/* Toast Notification */}
      {toast && (<div role="status" className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold">
          {toast}
        </div>)}
    </div>);
}
