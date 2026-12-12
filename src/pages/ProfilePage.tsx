import React, { useState, useEffect } from 'react';
import { Award, Bookmark, MapPin, Trash2, LogOut, CheckCircle2, Compass, Map, Utensils, Luggage, Search, ChevronRight, Plus, Target, Check, Lock } from 'lucide-react';
import { User, Destination, FoodProduct, Trip, District, Division, Language } from '../types';
import { PageRoute } from '../components/Navbar';
import { SafeImage } from '../components/SafeImage';
import { calculateTravelStats } from '../utils/tripOptimizer';

interface ProfilePageProps {
  lang: Language;
  user: User | null;
  districts: District[];
  divisions: Division[];
  onToggleVisitedDistrict: (districtId: string) => Promise<void>;
  destinations: Destination[];
  foods: FoodProduct[];
  onAuthSuccess: (user: User) => void;
  onLogout: () => void;
  onNavigate: (page: PageRoute, param?: string) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  lang,
  user,
  districts,
  divisions,
  onToggleVisitedDistrict,
  destinations,
  foods,
  onAuthSuccess,
  onLogout,
  onNavigate,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [trips, setTrips] = useState<Trip[]>([]);
  const [tripStatus, setTripStatus] = useState<'loading'|'ready'|'error'>('loading');
  const [districtQuery, setDistrictQuery] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [visitFilter, setVisitFilter] = useState<'all' | 'visited' | 'remaining'>('all');
  const [pendingDistrict, setPendingDistrict] = useState<string | null>(null);
  const [showTracker, setShowTracker] = useState(false);

  useEffect(() => {
    let active = true;
    setTrips([]);
    setTripStatus('loading');
    if (user?.id) {
      fetch('/api/user/trips')
        .then(r => { if (!r.ok) throw Error('Unable to load trips'); return r.json(); })
        .then(data => { if (active) { setTrips(data); setTripStatus('ready'); } })
        .catch(() => { if (active) setTripStatus('error'); });
    }
    return () => { active = false; };
  }, [user?.id]);

  const toggleDistrict = async (id: string) => {
    if (pendingDistrict) return;
    setPendingDistrict(id);
    try { await onToggleVisitedDistrict(id); }
    finally { setPendingDistrict(null); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Authentication failed');
      return;
    }
    onAuthSuccess(data.user);
  };

  const selectDemoAccount = (demoEmail: string) => {
    setAuthMode('login');
    setEmail(demoEmail);
    setPassword('');
    setError('');
  };

  const deleteTrip = async (id: string) => {
    const res = await fetch(`/api/user/trips/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setTrips((prev) => prev.filter((t) => t.id !== id));
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 pb-24">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {authMode === 'login' ? 'Sign In to BanglaVoyage' : 'Create Traveler Account'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Save trips, track 64 districts, and collect digital passport stamps.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 text-[#F42A41] text-xs font-medium">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-[#006A4E] text-white rounded-xl text-sm font-semibold hover:bg-[#00553E] cursor-pointer"
            >
              {authMode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 space-y-2">
            <div className="text-xs text-slate-400 text-center">Optional demo accounts · enter your locally configured password</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => selectDemoAccount('traveler@banglavoyage.com')}
                className="py-2 px-3 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-semibold text-slate-800 cursor-pointer"
              >
                Demo Traveler
              </button>
              <button
                type="button"
                onClick={() => selectDemoAccount('admin@banglavoyage.com')}
                className="py-2 px-3 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-semibold text-slate-800 cursor-pointer"
              >
                Demo Admin
              </button>
            </div>
          </div>

          <div className="text-center text-xs text-slate-600">
            {authMode === 'login' ? (
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className="text-[#006A4E] font-semibold hover:underline cursor-pointer"
              >
                Need an account? Register
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className="text-[#006A4E] font-semibold hover:underline cursor-pointer"
              >
                Already have an account? Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const savedPlaces = destinations.filter(d => user.savedDestinationIds.includes(d.id));
  const savedFoods = foods.filter(f => user.savedFoodIds.includes(f.id));
  const visited = new Set(user.visitedDistrictIds);
  const stats = calculateTravelStats(user.visitedDistrictIds, districts);
  const remaining = stats.totalCount - stats.visitedCount;
  const getName = (d: {name: string; nameBn: string}) => lang === 'bn' ? d.nameBn : d.name;
  const sortedDistricts = [...districts].sort((a,b) => a.name.localeCompare(b.name));
  const filteredDistricts = sortedDistricts.filter(d => {
    const q = districtQuery.trim().toLowerCase();
    return (divisionFilter === 'all' || d.divisionId === divisionFilter)
      && (visitFilter === 'all' || (visitFilter === 'visited' ? visited.has(d.id) : !visited.has(d.id)))
      && (!q || d.name.toLowerCase().includes(q) || d.nameBn.includes(q));
  });
  const milestones = [
    {goal: 1, label: 'First District', card: 'border-orange-200 bg-orange-50 text-orange-900', icon: 'bg-orange-200 text-orange-800'},
    {goal: 8, label: 'Explorer', card: 'border-slate-300 bg-slate-100 text-slate-800', icon: 'bg-slate-300 text-slate-800'},
    {goal: 32, label: 'Halfway There', card: 'border-amber-300 bg-amber-50 text-amber-900', icon: 'bg-amber-200 text-amber-800'},
    {goal: 64, label: 'Bangladesh Explorer', card: 'border-emerald-300 bg-emerald-50 text-emerald-900', icon: 'bg-emerald-200 text-emerald-800'},
  ].map(m => ({...m, earned: stats.visitedCount >= m.goal}));
  const nextGoal = milestones.find(m => !m.earned);
  const initials = user.name.trim().split(/\s+/).slice(0,2).map(n => n[0]?.toUpperCase()).join('') || 'T';
  const stamps = [...user.passportStamps].sort((a,b) => b.stampedAt.localeCompare(a.stampedAt));
  const statCards = [
    {label:'Districts visited', value:`${stats.visitedCount}/${stats.totalCount}`, icon:MapPin, detail:`${remaining} left to explore`},
    {label:'Divisions completed', value:`${stats.divisionsCompleted}/${stats.totalDivisions || 8}`, icon:Map, detail:'All districts in a division'},
    {label:'Saved places', value:savedPlaces.length, icon:Bookmark, detail:'Your travel wishlist'},
    {label:'Saved foods & products', value:savedFoods.length, icon:Utensils, detail:'Local favorites'},
    {label:'Saved trips', value:tripStatus === 'ready' ? trips.length : '—', icon:Luggage, detail:'Planned adventures'},
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-7">
      {/* Personal welcome and Bangladesh exploration progress */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-[#064b3b] text-white p-6 sm:p-8">
        <div aria-hidden className="absolute -right-24 -top-32 -z-10 size-96 rounded-full bg-emerald-500/15" />
        <div aria-hidden className="absolute -right-4 -bottom-36 -z-10 size-80 rounded-full border-2 border-white/10" />
        <div className="flex flex-wrap justify-between gap-5 items-start">
          <div className="flex gap-4 items-center min-w-0">
            <div className="size-16 sm:size-20 rounded-2xl shrink-0 flex items-center justify-center bg-white/15 border border-white/20 text-xl sm:text-2xl font-bold">{initials}</div>
            <div className="min-w-0">
              <div className="uppercase text-[11px] tracking-widest font-bold text-emerald-200">My Bangladesh Journey</div>
              <h1 className="text-2xl sm:text-3xl font-extrabold break-words mt-1">{user.name}</h1>
              <p className="text-xs text-emerald-100/80 break-all mt-1">{user.email}</p>
              <span className="text-[11px] inline-block mt-2 bg-white/10 px-2 py-1 rounded-md">{user.role === 'ADMIN' ? 'Administrator' : 'Traveler'}</span>
            </div>
          </div>
          <button type="button" onClick={onLogout} className="px-3 py-2 border border-white/25 rounded-xl text-xs font-semibold hover:bg-white/10 flex items-center gap-2">
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
        <div className="mt-8 grid grid-cols-1 md:grid-cols-[1fr_auto] items-center gap-5">
          <div>
            <div className="flex justify-between items-baseline gap-3">
              <div><p className="text-emerald-100 text-sm font-medium">Explore all of Bangladesh</p><p className="text-4xl font-extrabold mt-1">{stats.visitedCount}<span className="text-xl font-semibold text-emerald-200"> / {stats.totalCount} districts</span></p></div>
              <span className="text-2xl font-bold text-emerald-200">{stats.percentage}%</span>
            </div>
            <div role="progressbar" aria-label="Districts visited" aria-valuenow={stats.visitedCount} aria-valuemin={0} aria-valuemax={stats.totalCount} className="h-3 mt-4 bg-white/15 rounded-full overflow-hidden"><div className="h-full bg-[#F8D276] rounded-full transition-all" style={{width:stats.percentage+'%'}} /></div>
            <p className="mt-2 text-xs text-emerald-100/80">{remaining === 0 ? 'You have explored every district!' : `${remaining} districts still waiting to be explored.`}</p>
          </div>
          <div className="flex flex-wrap md:flex-col gap-2">
            <button type="button" onClick={() => {setShowTracker(true); requestAnimationFrame(() => document.getElementById('district-tracker')?.scrollIntoView({behavior:'smooth', block:'start'}));}} className="bg-white text-[#006A4E] hover:bg-emerald-50 py-2.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2"><Plus className="size-4" /> Mark visited districts</button>
            <button type="button" onClick={() => onNavigate('planner')} className="border border-white/30 hover:bg-white/10 py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"><Compass className="size-4" /> Plan a trip</button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {statCards.map(({label,value,icon:Icon,detail}) => <div key={label} className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="bg-emerald-50 text-[#006A4E] rounded-xl size-9 grid place-items-center mb-3"><Icon className="size-5" /></div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">{value}</p>
          <p className="text-xs font-semibold mt-1 text-slate-700">{label}</p>
          <p className="text-[11px] mt-1 text-slate-500">{detail}</p>
        </div>)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-5">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><h2 className="text-lg font-bold text-slate-900">Division progress</h2><p className="text-xs text-slate-500 mt-1">Complete every district in a division.</p></div>
            <button type="button" onClick={() => onNavigate('maps')} className="text-xs font-semibold text-[#006A4E] flex items-center gap-1">View maps <ChevronRight className="size-4" /></button>
          </div>
          <div className="grid sm:grid-cols-2 gap-x-5 gap-y-4">
            {divisions.map(div => {
              const ds = districts.filter(d => d.divisionId === div.id);
              const count = ds.filter(d => visited.has(d.id)).length;
              const percent = ds.length ? count / ds.length * 100 : 0;
              return <button key={div.id} type="button" onClick={() => {setDivisionFilter(div.id);setVisitFilter('all');setDistrictQuery('');setShowTracker(true);requestAnimationFrame(() => document.getElementById('district-tracker')?.scrollIntoView({behavior:'smooth'}));}} className="text-left rounded-lg hover:bg-slate-50 focus-visible:outline-[#006A4E] p-2 -m-2">
                <div className="flex justify-between text-xs font-semibold mb-2"><span>{getName(div)}</span><span className="text-[#006A4E] tabular-nums">{count}/{ds.length}</span></div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-[#006A4E] rounded-full" style={{width:percent+'%'}} /></div>
              </button>;
            })}
          </div>
        </section>
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2"><Award className="size-5 text-[#006A4E]" /><h2 className="text-lg font-bold">Travel milestones</h2></div>
          <div className="grid grid-cols-2 gap-3">{milestones.map(m => <div key={m.goal} className={`rounded-xl p-3 border ${m.card}`}>
            <div className="flex items-center justify-between gap-2"><span className={`rounded-full p-2 ${m.icon}`}><Target className="size-5" /></span>{m.earned ? <CheckCircle2 className="size-4" aria-label="Earned" /> : <Lock className="size-4 opacity-60" aria-label="Locked" />}</div>
            <div className="text-xs font-bold mt-2">{m.label}</div><div className="text-[11px] mt-1">{m.goal} {m.goal === 1 ? 'district' : 'districts'} · {m.earned ? 'Earned' : 'Locked'}</div>
          </div>)}</div>
          <p className="text-xs text-slate-500">{nextGoal ? `Visit ${nextGoal.goal - stats.visitedCount} more to unlock ${nextGoal.label}.` : 'All milestones earned!'}</p>
        </section>
      </div>

      {/* District check-in controls */}
      <section id="district-tracker" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 scroll-mt-24">
        <div className="flex flex-wrap justify-between gap-3 items-center">
          <div><h2 className="text-lg font-bold flex gap-2 items-center"><MapPin className="size-5 text-[#006A4E]" /> District tracker</h2><p className="text-xs text-slate-500 mt-1">Mark districts you have actually visited. Your progress updates automatically.</p></div>
          <button type="button" aria-expanded={showTracker} onClick={() => setShowTracker(v=>!v)} className="px-3 py-2 rounded-xl border border-[#006A4E]/30 text-[#006A4E] font-semibold text-xs">{showTracker ? 'Hide tracker' : 'Manage districts'}</button>
        </div>
        {showTracker && <div className="mt-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-44"><Search className="absolute left-3 top-2.5 size-4 text-slate-400" /><input aria-label="Search districts" className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm" value={districtQuery} onChange={e=>setDistrictQuery(e.target.value)} placeholder="Search districts..." /></div>
            <select aria-label="Filter division" value={divisionFilter} onChange={e=>setDivisionFilter(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"><option value="all">All divisions</option>{divisions.map(d=><option key={d.id} value={d.id}>{getName(d)}</option>)}</select>
            <select aria-label="Filter visit status" value={visitFilter} onChange={e=>setVisitFilter(e.target.value as typeof visitFilter)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"><option value="all">All districts</option><option value="visited">Visited</option><option value="remaining">Not visited</option></select>
          </div>
          <p className="text-xs text-slate-500">{filteredDistricts.length} districts · select to toggle visit status</p>
          {filteredDistricts.length===0 && <p className="text-sm text-slate-500 py-3">No matching districts.</p>}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">{filteredDistricts.map(d => <button key={d.id} type="button" disabled={pendingDistrict !== null} aria-pressed={visited.has(d.id)} onClick={()=>toggleDistrict(d.id)} className={`text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border disabled:opacity-70 ${visited.has(d.id) ? 'bg-emerald-50 border-emerald-300 text-[#006A4E]' : 'border-slate-200 text-slate-700 hover:border-emerald-500'}`}><span className="truncate">{getName(d)}</span>{visited.has(d.id) ? <Check className="size-4 shrink-0" /> : <Plus className="size-4 shrink-0 text-slate-400" />}</button>)}</div>
        </div>}
      </section>

      {/* Earned stamp history */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex justify-between gap-3 items-center"><div><h2 className="text-lg font-bold flex items-center gap-2"><Award className="size-5 text-[#006A4E]" /> Bangladesh Travel Passport</h2><p className="text-xs text-slate-500 mt-1">Souvenir stamps earned from district check-ins. Previously earned stamps remain in your history.</p></div><span className="rounded-full py-1 px-3 bg-emerald-50 text-[#006A4E] text-xs font-bold whitespace-nowrap">{stamps.length} stamps</span></div>
        {stamps.length===0 ? <p className="text-sm text-slate-500">Mark your first visited district to collect a stamp.</p> : <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">{stamps.map((stamp,i)=><div key={stamp.district+stamp.stampName+i} className="border-2 border-dashed border-[#006A4E]/35 rounded-xl p-3 bg-emerald-50/50 text-center"><Award className="size-7 text-[#006A4E] mx-auto mb-2" /><div className="font-bold text-xs">{stamp.stampName}</div><div className="text-[11px] text-slate-500 mt-1">{stamp.stampedAt}</div></div>)}</div>}
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3"><h2 className="text-lg font-bold flex items-center gap-2"><Luggage className="size-5 text-[#006A4E]" /> Saved trips</h2><button type="button" onClick={()=>onNavigate('planner')} className="text-xs text-[#006A4E] font-semibold flex items-center gap-1"><Plus className="size-4" /> Plan another trip</button></div>
        {tripStatus==='loading' ? <p className="text-sm text-slate-500">Loading trips…</p> : tripStatus==='error' ? <p className="text-sm text-slate-500">Unable to load saved trips. Reopen the dashboard to retry.</p> : trips.length===0 ? <div className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">No saved trips yet. Plan your next adventure!</div> : <div className="grid md:grid-cols-2 gap-3">{trips.map(tr=><article key={tr.id} className="border border-slate-200 rounded-xl p-4 space-y-3"><div className="flex justify-between items-start gap-2"><div><h3 className="font-bold text-sm">{tr.title}</h3><p className="text-xs text-slate-500 mt-1">{tr.startLocation} · {tr.days} days · {tr.people} travelers · {tr.transportMode}</p></div><button type="button" aria-label={`Delete ${tr.title}`} onClick={()=>deleteTrip(tr.id)} className="p-2 text-slate-400 hover:text-rose-600"><Trash2 className="size-4" /></button></div><div className="flex justify-between border-t border-slate-100 pt-2 text-xs"><span className="text-slate-500">{tr.destinationIds.length} destinations</span><strong className="text-[#006A4E]">৳{tr.totalEstimatedBdt.toLocaleString()}</strong></div></article>)}</div>}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex justify-between items-center gap-2"><h2 className="font-bold flex items-center gap-2"><Bookmark className="size-5 text-[#006A4E]" /> Saved places ({savedPlaces.length})</h2><button type="button" onClick={()=>onNavigate('explore')} className="text-xs text-[#006A4E] font-semibold">Explore</button></div>
          {savedPlaces.length===0 && <p className="text-sm text-slate-500">Save destinations to build your travel wishlist.</p>}
          <div className="space-y-2 max-h-96 overflow-auto">{savedPlaces.map(p=><button key={p.id} type="button" onClick={()=>onNavigate('destination',p.id)} className="flex items-center w-full text-left gap-3 rounded-xl border border-slate-100 p-2 hover:bg-slate-50"><SafeImage src={p.imageUrl} alt={p.name} compact className="size-16 shrink-0 rounded-lg object-cover" /><span className="flex-1 min-w-0"><span className="block text-sm font-semibold">{getName(p)}</span><span className="block text-xs text-slate-500">{p.districtName} · {p.category}</span>{p.imageUrl.includes('photoContext=') && <span className="text-[10px] text-slate-400">Context image</span>}</span><ChevronRight className="size-4 text-slate-400 shrink-0" /></button>)}</div>
        </section>
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex justify-between items-center gap-2"><h2 className="font-bold flex items-center gap-2"><Utensils className="size-5 text-[#006A4E]" /> Saved foods & products ({savedFoods.length})</h2><button type="button" onClick={()=>onNavigate('food')} className="text-xs text-[#006A4E] font-semibold">Browse</button></div>
          {savedFoods.length===0 && <p className="text-sm text-slate-500">Save regional specialties you want to discover.</p>}
          <div className="space-y-2 max-h-96 overflow-auto">{savedFoods.map(f=><article key={f.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2"><SafeImage src={f.imageUrl} alt={f.name} compact className="size-16 shrink-0 rounded-lg object-cover" /><div className="min-w-0"><span className="block text-sm font-semibold">{getName(f)}</span><span className="block text-xs text-slate-500">{f.districtName} · {f.type}</span>{f.imageUrl.includes('photoContext=') && <span className="text-[10px] text-slate-400">{f.imageUrl.includes('photoContext=related')?'Related image':'Representative image'}</span>}</div></article>)}</div>
        </section>
      </div>
    </div>
  );
};
