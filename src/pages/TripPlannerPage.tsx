import React, { useState, useMemo } from 'react';
import { ArrowUp, ArrowDown, Printer, Save, Sparkles, Check } from 'lucide-react';
import { Destination, District, Language, User } from '../types';
import { generateItinerary } from '../utils/tripOptimizer';

interface TripPlannerPageProps {
  lang: Language;
  districts: District[];
  destinations: Destination[];
  user: User | null;
  onTripSaved: () => void;
  onNotify: (msg: string) => void;
}

export const TripPlannerPage: React.FC<TripPlannerPageProps> = ({
  lang,
  districts,
  destinations,
  user,
  onTripSaved,
  onNotify,
}) => {
  const [startLocation, setStartLocation] = useState('Dhaka');
  const [selectedIds, setSelectedIds] = useState<string[]>(['dest-4', 'dest-7', 'dest-16']);
  const [days, setDays] = useState(3);
  const [people, setPeople] = useState(2);
  const [budgetBdt, setBudgetBdt] = useState(20000);
  const [travelStyle, setTravelStyle] = useState<'Budget' | 'Standard' | 'Comfortable'>('Standard');
  const [transportMode, setTransportMode] = useState<'Train' | 'Bus' | 'Car' | 'Mixed'>('Train');
  const [optimize, setOptimize] = useState(true);
  const [tripTitle, setTripTitle] = useState('My Bangladesh Journey');
  const [saving, setSaving] = useState(false);

  const startDistrict = useMemo(
    () => districts.find((d) => d.name === startLocation) || districts[0],
    [districts, startLocation]
  );

  const selectedDestinations = useMemo(() => {
    return selectedIds
      .map((id) => destinations.find((d) => d.id === id))
      .filter((d): d is Destination => Boolean(d));
  }, [selectedIds, destinations]);

  const itinerary = useMemo(() => {
    return generateItinerary({
      startLocation,
      startLat: startDistrict?.lat || 23.8103,
      startLng: startDistrict?.lng || 90.4125,
      destinations: selectedDestinations,
      days,
      people,
      budgetBdt,
      travelStyle,
      transportMode,
      optimize,
    });
  }, [
    startLocation,
    startDistrict,
    selectedDestinations,
    days,
    people,
    budgetBdt,
    travelStyle,
    transportMode,
    optimize,
  ]);

  const toggleDestination = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const moveDestination = (index: number, direction: -1 | 1) => {
    setOptimize(false);
    setSelectedIds((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleSaveTrip = async () => {
    if (!user) {
      onNotify('Please sign in on the My Journey page to save your trip.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/user/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: tripTitle || `${startLocation} Trip`,
          startLocation,
          days,
          people,
          budgetBdt,
          travelStyle,
          transportMode,
          totalEstimatedBdt: itinerary.costs.totalBdt,
          destinationIds: itinerary.orderedDestinations.map((d) => d.id),
        }),
      });
      if (res.ok) {
        onNotify('Trip saved to My Journey!');
        onTripSaved();
      } else {
        onNotify('Could not save trip.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            {lang === 'bn' ? 'স্মার্ট ট্রিপ প্ল্যানার' : 'Interactive Trip Planner'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure your starting point, destinations, budget, and transport to generate a day-by-day itinerary.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:border-[#006A4E] flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / PDF</span>
          </button>
          <button
            type="button"
            onClick={handleSaveTrip}
            disabled={saving}
            className="px-4 py-2 bg-[#006A4E] text-white rounded-xl text-xs font-semibold hover:bg-[#00553E] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Trip'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: 7-Step Configuration */}
        <div className="lg:col-span-5 space-y-5 bg-white border border-slate-200 rounded-2xl p-6 no-print">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Trip Title</label>
            <input
              type="text"
              value={tripTitle}
              onChange={(e) => setTripTitle(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
            />
          </div>

          {/* Step 1: Starting From */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              1. Where are you starting from?
            </label>
            <select
              value={startLocation}
              onChange={(e) => setStartLocation(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
            >
              {districts.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name} ({d.nameBn})
                </option>
              ))}
            </select>
          </div>

          {/* Step 2: Select Destinations */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              2. Which places do you want to visit? ({selectedIds.length} selected)
            </label>
            <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1">
              {destinations.map((dest) => {
                const checked = selectedIds.includes(dest.id);
                return (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => toggleDestination(dest.id)}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer ${
                      checked ? 'bg-[#006A4E]/10 text-[#006A4E] font-semibold' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span>
                      {dest.name} · <span className="text-slate-400">{dest.districtName}</span>
                    </span>
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3 & 4: Days & People */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">3. How many days?</label>
              <input
                type="number"
                min={1}
                max={15}
                value={days}
                onChange={(e) => setDays(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">4. How many people?</label>
              <input
                type="number"
                min={1}
                max={20}
                value={people}
                onChange={(e) => setPeople(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular"
              />
            </div>
          </div>

          {/* Step 5: Budget */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              5. Budget (BDT ৳)
            </label>
            <input
              type="number"
              min={1000}
              step={1000}
              value={budgetBdt}
              onChange={(e) => setBudgetBdt(Math.max(1000, Number(e.target.value)))}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular"
            />
          </div>

          {/* Step 6: Travel Style */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">6. Travel Style</label>
            <div className="grid grid-cols-3 gap-2">
              {(['Budget', 'Standard', 'Comfortable'] as const).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setTravelStyle(style)}
                  className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    travelStyle === style
                      ? 'bg-[#006A4E] text-white border-[#006A4E]'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          {/* Step 7: Transportation */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">7. Transportation</label>
            <div className="grid grid-cols-4 gap-2">
              {(['Train', 'Bus', 'Car', 'Mixed'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTransportMode(mode)}
                  className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    transportMode === mode
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Smart Route Optimization */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#006A4E]" />
              <span className="text-xs font-semibold text-slate-800">Optimize Route (Distance-Based)</span>
            </div>
            <button
              type="button"
              onClick={() => setOptimize(!optimize)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                optimize ? 'bg-[#006A4E] text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {optimize ? 'Optimized' : 'Manual'}
            </button>
          </div>
        </div>

        {/* Right: Generated Itinerary & Cost Breakdown */}
        <div className="lg:col-span-7 space-y-6">
          {/* Cost Summary */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">{tripTitle}</h2>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                  itinerary.costs.withinBudget
                    ? 'bg-emerald-50 text-[#006A4E]'
                    : 'bg-rose-50 text-[#F42A41]'
                }`}
              >
                {itinerary.costs.withinBudget ? 'Within Budget' : 'Over Budget'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">Transport ({transportMode})</div>
                <div className="font-bold font-mono-tabular text-slate-900">
                  ৳{itinerary.costs.transportBdt.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Hotel ({Math.max(0, days - 1)} nights)</div>
                <div className="font-bold font-mono-tabular text-slate-900">
                  ৳{itinerary.costs.hotelBdt.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Food ({people} people)</div>
                <div className="font-bold font-mono-tabular text-slate-900">
                  ৳{itinerary.costs.foodBdt.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Entry Fees</div>
                <div className="font-bold font-mono-tabular text-slate-900">
                  ৳{itinerary.costs.entryFeesBdt.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Total Estimated</div>
                <div className="text-base font-extrabold font-mono-tabular text-[#006A4E]">
                  ৳{itinerary.costs.totalBdt.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Cost Per Person</div>
                <div className="font-bold font-mono-tabular text-slate-900">
                  ৳{itinerary.costs.perPersonBdt.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Manual Reorder Strip */}
          {selectedIds.length > 1 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 no-print">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                Stop Order (Reorder Manually)
              </h3>
              <div className="space-y-2">
                {itinerary.orderedDestinations.map((stop, idx) => (
                  <div
                    key={stop.id}
                    className="flex items-center justify-between px-3 py-2 bg-slate-50 rounded-xl text-xs"
                  >
                    <span className="font-semibold text-slate-800">
                      {idx + 1}. {stop.name}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveDestination(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move ${stop.name} up`}
                        className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveDestination(idx, 1)}
                        disabled={idx === itinerary.orderedDestinations.length - 1}
                        aria-label={`Move ${stop.name} down`}
                        className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Day-by-Day Itinerary */}
          <div className="space-y-4">
            {itinerary.dayPlans.map((plan) => (
              <div key={plan.day} className="bg-white border border-slate-200 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-bold text-slate-900">{plan.title}</h3>
                  <span className="text-xs font-mono-tabular text-slate-500">
                    {plan.distanceKm} km · ~{plan.travelTimeHours} hrs
                  </span>
                </div>
                {plan.stops.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Leisure, local shopping, and return journey to {startLocation}.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {plan.stops.map((s) => (
                      <li
                        key={s.id}
                        className="text-sm text-slate-700 flex items-center justify-between py-1.5 border-b border-slate-100 last:border-none"
                      >
                        <span className="font-medium">{s.name}</span>
                        <span className="text-xs text-slate-500">{s.districtName}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
