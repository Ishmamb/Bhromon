import React, { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { District, Destination, FoodProduct, Train, Article, User } from '../types';

interface AdminPageProps {
  user: User | null;
  districts: District[];
  destinations: Destination[];
  foods: FoodProduct[];
  trains: Train[];
  articles: Article[];
  onRefreshData: () => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  user,
  districts,
  destinations,
  foods,
  trains,
  articles,
  onRefreshData,
}) => {
  const [tab, setTab] = useState<'destinations' | 'foods' | 'trains' | 'articles' | 'users'>('destinations');
  const [usersList, setUsersList] = useState<Array<{ id: string; name: string; email: string; role: string }>>([]);

  // New Destination form
  const [destName, setDestName] = useState('');
  const [destDistrictId, setDestDistrictId] = useState(districts[0]?.id || 'dist-dhaka');
  const [destCategory, setDestCategory] = useState('Beach');
  const [destCost, setDestCost] = useState(4000);

  // New Food form
  const [foodName, setFoodName] = useState('');
  const [foodDistrictId, setFoodDistrictId] = useState(districts[0]?.id || 'dist-dhaka');
  const [foodType, setFoodType] = useState('Famous Food');

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      fetch('/api/admin/users')
        .then((r) => (r.ok ? r.json() : []))
        .then(setUsersList)
        .catch(() => {});
    }
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Admin Access Required</h1>
        <p className="text-sm text-slate-600 mt-2">
          Please sign in with an Admin account on the My Journey page.
        </p>
      </div>
    );
  }

  const handleCreateDestination = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destName.trim()) return;
    const res = await fetch('/api/admin/destinations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: destName.trim(),
        districtId: destDistrictId,
        category: destCategory,
        estimatedCostBdt: destCost,
      }),
    });
    if (res.ok) {
      setDestName('');
      onRefreshData();
    }
  };

  const handleDeleteDestination = async (id: string) => {
    const res = await fetch(`/api/admin/destinations/${id}`, { method: 'DELETE' });
    if (res.ok) onRefreshData();
  };

  const handleCreateFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName.trim()) return;
    const res = await fetch('/api/admin/foods', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: foodName.trim(),
        districtId: foodDistrictId,
        type: foodType,
      }),
    });
    if (res.ok) {
      setFoodName('');
      onRefreshData();
    }
  };

  const handleDeleteFood = async (id: string) => {
    const res = await fetch(`/api/admin/foods/${id}`, { method: 'DELETE' });
    if (res.ok) onRefreshData();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Admin Management Panel</h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage destinations, regional foods, train schedules, articles, and users.
        </p>
      </div>

      {/* Overview Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: 'Districts', count: districts.length },
          { label: 'Destinations', count: destinations.length },
          { label: 'Foods', count: foods.length },
          { label: 'Trains', count: trains.length },
          { label: 'Articles', count: articles.length },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-slate-200 rounded-2xl p-4">
            <div className="text-xs text-slate-500">{stat.label}</div>
            <div className="text-2xl font-extrabold font-mono-tabular text-slate-900 mt-0.5">
              {stat.count}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
        {(['destinations', 'foods', 'trains', 'articles', 'users'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg capitalize cursor-pointer ${
              tab === t ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'destinations' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateDestination}
            className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
          >
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Destination Name</label>
              <input
                type="text"
                required
                value={destName}
                onChange={(e) => setDestName(e.target.value)}
                placeholder="e.g., Amiakhum Waterfall"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">District</label>
              <select
                value={destDistrictId}
                onChange={(e) => setDestDistrictId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
              <select
                value={destCategory}
                onChange={(e) => setDestCategory(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
              >
                {['Beach', 'Hill', 'Forest', 'Waterfall', 'Lake', 'Historical', 'Religious'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="py-2 px-4 bg-[#006A4E] text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Place</span>
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {destinations.slice(0, 20).map((d) => (
              <div key={d.id} className="p-4 flex items-center justify-between text-sm">
                <div>
                  <span className="font-bold text-slate-900">{d.name}</span>
                  <span className="text-xs text-slate-500 ml-2">
                    {d.category} · {d.districtName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteDestination(d.id)}
                  aria-label={`Delete ${d.name}`}
                  className="p-1.5 text-slate-400 hover:text-[#F42A41] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'foods' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateFood}
            className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Food / Product Name</label>
              <input
                type="text"
                required
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                placeholder="e.g., Muktagacha Monda"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">District</label>
              <select
                value={foodDistrictId}
                onChange={(e) => setFoodDistrictId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Type</label>
              <select
                value={foodType}
                onChange={(e) => setFoodType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
              >
                {['Famous Food', 'Sweets', 'Handicrafts', 'Traditional Products', 'Clothing'].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="py-2 px-4 bg-[#006A4E] text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Food</span>
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {foods.map((f) => (
              <div key={f.id} className="p-4 flex items-center justify-between text-sm">
                <div>
                  <span className="font-bold text-slate-900">{f.name}</span>
                  <span className="text-xs text-slate-500 ml-2">
                    {f.type} · {f.districtName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteFood(f.id)}
                  aria-label={`Delete ${f.name}`}
                  className="p-1.5 text-slate-400 hover:text-[#F42A41] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'trains' && (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {trains.map((tr) => (
            <div key={tr.id} className="p-4 flex items-center justify-between text-sm">
              <div>
                <span className="font-bold text-slate-900">{tr.name}</span>
                <span className="text-xs text-slate-500 ml-2">
                  {tr.fromStation} → {tr.toStation} ({tr.departureTime})
                </span>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-[#006A4E]">৳{tr.fareBdt}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'articles' && (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {articles.map((a) => (
            <div key={a.id} className="p-4 flex items-center justify-between text-sm">
              <div>
                <span className="font-bold text-slate-900">{a.title}</span>
                <span className="text-xs text-slate-500 ml-2">
                  {a.category} · By {a.author}
                </span>
              </div>
              <span className="text-xs text-slate-400">{a.createdAt}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {usersList.map((u) => (
            <div key={u.id} className="p-4 flex items-center justify-between text-sm">
              <div>
                <span className="font-bold text-slate-900">{u.name}</span>
                <span className="text-xs text-slate-500 ml-2">{u.email}</span>
              </div>
              <span className="text-xs font-mono-tabular font-semibold text-[#006A4E]">{u.role}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
