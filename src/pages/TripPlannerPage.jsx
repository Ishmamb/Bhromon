import React, { useState, useMemo, useEffect } from 'react';
import { ArrowUp, ArrowDown, Printer, Save, Sparkles, Check } from 'lucide-react';
import { bangladeshDate } from '../utils/tripOptimizer.js';
import { filterPlannerDestinations, plannerDistrictOptions } from '../utils/plannerFilters.js';
export const TripPlannerPage = ({ lang, divisions, districts, destinations, user, onTripSaved, onNotify, }) => {
    const [startLocation, setStartLocation] = useState('Dhaka');
    const [selectedIds, setSelectedIds] = useState(['dest-4', 'dest-7', 'dest-16']);
    const [divisionFilter, setDivisionFilter] = useState('all');
    const [districtFilter, setDistrictFilter] = useState('all');
    const [days, setDays] = useState(3);
    const [people, setPeople] = useState(2);
    const [budgetBdt, setBudgetBdt] = useState(20000);
    const [travelStyle, setTravelStyle] = useState('Standard');
    const [transportMode, setTransportMode] = useState('Train');
    const [optimize, setOptimize] = useState(true);
    const [travelDate, setTravelDate] = useState(() => bangladeshDate());
    const [estimateState, setEstimateState] = useState(null);
    const [retryEstimate, setRetryEstimate] = useState(0);
    const [tripTitle, setTripTitle] = useState('My Bangladesh Journey');
    const [saving, setSaving] = useState(false);
    const selectedDestinations = useMemo(() => {
        return selectedIds
            .map((id) => destinations.find((d) => d.id === id))
            .filter((d) => Boolean(d));
    }, [selectedIds, destinations]);
    const districtOptions = useMemo(() => plannerDistrictOptions(districts, divisionFilter, lang), [districts, divisionFilter, lang]);
    const visibleDestinations = useMemo(() => filterPlannerDestinations(destinations, districts, divisionFilter, districtFilter), [destinations, districts, divisionFilter, districtFilter]);
    const hiddenSelectedCount = selectedDestinations.filter(dest => !visibleDestinations.some(visible => visible.id === dest.id)).length;
    const filtersActive = divisionFilter !== 'all' || districtFilter !== 'all';
    const resetFilters = () => {
        setDivisionFilter('all');
        setDistrictFilter('all');
    };
    const locationLabel = location => lang === 'bn' ? location.nameBn || location.name : location.name;
    const hasDestinations = selectedDestinations.length > 0;
    const estimateKey = JSON.stringify({
        startLocation, travelDate, days, people, budgetBdt, travelStyle, transportMode, optimize,
        destinationIds: selectedDestinations.map(d => d.id),
    });
    const currentEstimate = estimateState?.key === estimateKey ? estimateState : null;
    const estimateReady = currentEstimate?.status === 'ready';
    const itinerary = estimateReady ? currentEstimate.data : { orderedDestinations: selectedDestinations, dayPlans: [] };
    const costs = itinerary.costs;
    useEffect(() => {
        if (!hasDestinations || !travelDate) return;
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const response = await fetch('/api/trips/estimate', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: estimateKey, signal: controller.signal,
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error || 'Could not calculate trip.');
                if (data.calculatedBy !== 'server' || !data.costs) throw new Error('The backend did not return a trip estimate.');
                if (!controller.signal.aborted) setEstimateState({ key: estimateKey, status: 'ready', data });
            } catch (error) {
                if (!controller.signal.aborted) setEstimateState({
                    key: estimateKey, status: 'error',
                    message: error.message || 'Could not contact the trip planner. Please try again.',
                });
            }
        }, 200);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [estimateKey, hasDestinations, travelDate, retryEstimate]);
    const bdt = (amount) => `৳${amount.toLocaleString('en-BD')}`;
    const toggleDestination = (id) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };
    const moveDestination = (index, direction) => {
        const next = itinerary.orderedDestinations.map(d => d.id);
        const target = index + direction;
        if (target < 0 || target >= next.length) return;
        [next[index], next[target]] = [next[target], next[index]];
        setOptimize(false);
        setSelectedIds(next);
    };
    const handleSaveTrip = async () => {
        if (!estimateReady) return;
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
                    ...JSON.parse(estimateKey),
                    title: tripTitle || `${startLocation} Trip`,
                    optimize: false,
                    destinationIds: itinerary.orderedDestinations.map(d => d.id),
                }),
            });
            const saved = await res.json();
            if (res.ok) {
                const changed = saved.totalEstimatedBdt !== costs.totalBdt;
                onNotify(changed ? `Trip saved with updated server estimate: ${bdt(saved.totalEstimatedBdt)}.`
                    : saved.isFeasible === false ? 'Trip saved. Review the itinerary warnings before traveling.'
                    : 'Trip saved to My Journey!');
                onTripSaved();
            } else {
                onNotify(saved.error || 'Could not save trip.');
            }
        }
        catch {
            onNotify('Could not connect to the server to save your trip.');
        }
        finally {
            setSaving(false);
        }
    };
    return (<div className="page-shell py-10 pb-24 space-y-8">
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
          <button type="button" onClick={() => window.print()} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:border-[#006A4E] flex items-center gap-1.5 cursor-pointer">
            <Printer className="w-4 h-4"/>
            <span>Print / PDF</span>
          </button>
          <button type="button" onClick={handleSaveTrip} disabled={saving || !estimateReady} className="px-4 py-2 bg-[#006A4E] text-white rounded-xl text-xs font-semibold hover:bg-[#00553E] flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
            <Save className="w-4 h-4"/>
            <span>{saving ? 'Saving...' : 'Save Trip'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: 7-Step Configuration */}
        <div className="lg:col-span-5 space-y-5 bg-white border border-slate-200 rounded-2xl p-6 no-print">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Trip Title</label>
            <input type="text" value={tripTitle} onChange={(e) => setTripTitle(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"/>
          </div>

          {/* Step 1: Starting From */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              1. Where are you starting from?
            </label>
            <select value={startLocation} onChange={(e) => setStartLocation(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white">
              {districts.map((d) => (<option key={d.id} value={d.name}>
                  {d.name} ({d.nameBn})
                </option>))}
            </select>
          </div>

          {/* Step 2: Select Destinations */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {lang === 'bn' ? '২. কোন জায়গাগুলো দেখতে চান?' : '2. Which places do you want to visit?'} ({selectedDestinations.length} {lang === 'bn' ? 'নির্বাচিত' : 'selected'})
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
              <label className="block min-w-0 text-xs font-medium text-slate-600">
                {lang === 'bn' ? 'বিভাগ' : 'Division'}
                <select value={divisionFilter} onChange={e => {
                    setDivisionFilter(e.target.value);
                    setDistrictFilter('all');
                }} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white">
                  <option value="all">{lang === 'bn' ? 'সব বিভাগ' : 'All divisions'}</option>
                  {divisions.map(division => <option key={division.id} value={division.id}>{locationLabel(division)}</option>)}
                </select>
              </label>
              <label className="block min-w-0 text-xs font-medium text-slate-600">
                {lang === 'bn' ? 'জেলা' : 'District'}
                <select value={districtFilter} onChange={e => setDistrictFilter(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white">
                  <option value="all">{lang === 'bn' ? 'সব জেলা' : 'All districts'}</option>
                  {districtOptions.map(district => <option key={district.id} value={district.id}>{locationLabel(district)}</option>)}
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs text-slate-500">
              <span role="status">{visibleDestinations.length} {lang === 'bn' ? 'টি দর্শনীয় স্থান' : 'places available'}</span>
              {filtersActive && <button type="button" onClick={resetFilters} className="font-semibold text-[#006A4E] hover:underline cursor-pointer">
                {lang === 'bn' ? 'ফিল্টার মুছুন' : 'Clear filters'}
              </button>}
            </div>
            {hiddenSelectedCount > 0 && <p className="text-xs text-slate-600 mb-2">
              {lang === 'bn' ? `এই ফিল্টারের বাইরে ${hiddenSelectedCount}টি নির্বাচিত স্থান ভ্রমণ পরিকল্পনায় রয়েছে।` : `${hiddenSelectedCount} selected outside these filters remain in your trip.`}
            </p>}
            <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1">
              {visibleDestinations.length === 0 && <p className="px-3 py-4 text-xs text-slate-500 text-center">{lang === 'bn' ? 'এই ফিল্টারে কোনো দর্শনীয় স্থান পাওয়া যায়নি।' : 'No places match these filters.'}</p>}
              {visibleDestinations.map((dest) => {
            const checked = selectedIds.includes(dest.id);
            return (<button key={dest.id} type="button" aria-pressed={checked} onClick={() => toggleDestination(dest.id)} className={`w-full text-left px-3 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer ${checked ? 'bg-[#006A4E]/10 text-[#006A4E] font-semibold' : 'hover:bg-slate-50 text-slate-700'}`}>
                    <span>
                      {locationLabel(dest)} · <span className="text-slate-500">{lang === 'bn' ? dest.districtNameBn || dest.districtName : dest.districtName}</span>
                    </span>
                    {checked && <Check className="w-3.5 h-3.5"/>}
                  </button>);
        })}
            </div>
          </div>

          <div>
            <label htmlFor="trip-date" className="block text-xs font-semibold text-slate-700 mb-1">{lang === 'bn' ? 'ভ্রমণের শুরুর তারিখ' : 'Travel start date'}</label>
            <input id="trip-date" type="date" value={travelDate} onChange={e => setTravelDate(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"/>
          </div>
          {/* Step 3 & 4: Days & People */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">3. How many days?</label>
              <input type="number" min={1} max={15} value={days} onChange={(e) => setDays(Math.max(1, Math.min(15, Math.floor(Number(e.target.value)))))} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular"/>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">4. How many people?</label>
              <input type="number" min={1} max={20} value={people} onChange={(e) => setPeople(Math.max(1, Math.min(20, Math.floor(Number(e.target.value)))))} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular"/>
            </div>
          </div>

          {/* Step 5: Budget */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              5. Budget (BDT ৳)
            </label>
            <input type="number" min={1000} step={1000} value={budgetBdt} onChange={(e) => setBudgetBdt(Math.min(2147483647, Math.max(1000, Math.floor(Number(e.target.value)))))} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular"/>
          </div>

          {/* Step 6: Travel Style */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">6. Travel Style</label>
            <div className="grid grid-cols-3 gap-2">
              {['Budget', 'Standard', 'Comfortable'].map((style) => (<button key={style} type="button" onClick={() => setTravelStyle(style)} className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${travelStyle === style
                ? 'bg-[#006A4E] text-white border-[#006A4E]'
                : 'bg-white text-slate-700 border-slate-200'}`}>
                  {style}
                </button>))}
            </div>
          </div>

          {/* Step 7: Transportation */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">7. Transportation</label>
            <div className="grid grid-cols-4 gap-2">
              {['Train', 'Bus', 'Car', 'Mixed'].map((mode) => (<button key={mode} type="button" onClick={() => setTransportMode(mode)} className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${transportMode === mode
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200'}`}>
                  {mode}
                </button>))}
            </div>
          </div>

          {/* Smart Route Optimization */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#006A4E]"/>
              <span className="text-xs font-semibold text-slate-800">Optimize Route (Distance-Based)</span>
            </div>
            <button type="button" onClick={() => setOptimize(!optimize)} className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${optimize ? 'bg-[#006A4E] text-white' : 'bg-slate-100 text-slate-600'}`}>
              {optimize ? 'Optimized' : 'Manual'}
            </button>
          </div>
        </div>

        {/* Right: Generated Itinerary & Cost Breakdown */}
        <div className="lg:col-span-7 space-y-6">
          {/* Cost Summary */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Estimated Trip Cost</h2>
                <p className="text-xs text-slate-500">{days} days · {people} travelers · {travelStyle}</p>
              </div>
              {estimateReady && <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${costs.withinBudget ? 'bg-emerald-50 text-[#006A4E]' : 'bg-rose-50 text-[#F42A41]'}`}>
                {costs.withinBudget ? 'Within Budget' : 'Over Budget'}
              </span>}
            </div>
            {estimateReady ? <>
              <div className="bg-emerald-50 rounded-xl p-4 space-y-2">
                <div className="text-xs text-slate-600">Recommended budget for the whole group · server calculated</div>
                <div className="text-2xl font-extrabold font-mono-tabular text-[#006A4E]">{bdt(costs.totalBdt)}</div>
                <div className="text-sm text-slate-700">Estimated range: <strong>{bdt(costs.lowBdt)} – {bdt(costs.highBdt)}</strong></div>
                <div className="text-xs text-slate-600">{bdt(costs.perPersonBdt)} per person · includes a 10% contingency</div>
              </div>
              <div className="space-y-2">
                {[
                  [`Transport (${transportMode})`, costs.transportBdt],
                  ['Local transport', costs.localTransportBdt],
                  [`Hotel (${costs.assumptions.rooms} rooms × ${costs.assumptions.nights} nights)`, costs.hotelBdt],
                  [`Food (${people} travelers × ${days} days)`, costs.foodBdt],
                  ['Entry fees', costs.entryFeesBdt],
                  ['Contingency (10%)', costs.contingencyBdt],
                ].map(([label, amount]) => (
                  <div key={label} className="flex justify-between items-center gap-3 text-sm py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">{label}</span>
                    <span className="font-semibold font-mono-tabular text-slate-900 whitespace-nowrap">{bdt(amount)}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                  <span className="text-slate-500">Your group budget: {bdt(budgetBdt)}</span>
                  <strong className={costs.withinBudget ? 'text-[#006A4E]' : 'text-rose-600'}>
                    {bdt(Math.abs(costs.budgetDifferenceBdt))} {costs.withinBudget ? 'remaining' : 'over budget'}
                  </strong>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden" role="progressbar" aria-label="Estimated share of budget" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(costs.totalBdt / budgetBdt * 100))}>
                  <div className={`h-full rounded-full ${costs.withinBudget ? 'bg-[#006A4E]' : 'bg-rose-500'}`} style={{width: `${Math.min(100, costs.totalBdt / budgetBdt * 100)}%`}}/>
                </div>
                {costs.withinBudget && costs.highBdt > budgetBdt && <p className="text-xs text-amber-700">The higher-cost scenario may exceed your budget.</p>}
              </div>
              <details className="text-xs text-slate-600">
                <summary className="font-semibold text-slate-700 cursor-pointer">How is this estimate calculated?</summary>
                <ul className="space-y-1 mt-2 list-disc pl-4">
                  <li>Approx. {itinerary.totalDistanceKm.toLocaleString()} km round trip using geographic distances, district centres and transport-specific allowances (not navigation distances).</li>
                  <li>Season: {costs.assumptions.seasons.join(' / ')}. Hotel, food and transport adjustments are planning assumptions, not live prices.</li>
                  <li>{bdt(costs.assumptions.hotelPerRoom)} base per room per night (2 people per room).</li>
                  <li>{bdt(costs.assumptions.foodPerPerson)} base per person per day for meals.</li>
                  {transportMode !== 'Car' && <li>{bdt(costs.assumptions.localPerPerson)} base per person per day for local transport; longer transfers use an estimated ৳5/km per person when higher.</li>}
                  {transportMode === 'Car' && <li>{costs.assumptions.vehicles} vehicle(s), up to four travelers each.</li>}
                  <li>Transport legs: {costs.assumptions.verifiedLegs} source-checked fares, {costs.assumptions.referenceLegs} unverified catalogue references, {costs.assumptions.estimatedLegs} estimated; local transfers use a daily allowance.</li>
                  {itinerary.dayPlans.flatMap(day => day.legs).filter(leg => leg.fareSource === 'verified').map((leg, index) => <li key={index}>{leg.from} → {leg.to}: {bdt(leg.fareUnitBdt)} per {leg.fareUnit} ({leg.fareClass}), checked {leg.verifiedOn}. <a href={leg.sourceUrl} target="_blank" rel="noreferrer" className="underline">Fare source</a></li>)}
                  {costs.assumptions.unknownFeeCount > 0 && <li>Unknown entry fees have a ৳50 per-person allowance per place.</li>}
                </ul>
              </details>
              <p className="text-xs text-slate-500 leading-relaxed">Planning estimates only; source-checked fares are dated references, not live quotes or bookings. Route distances, seasons and costs may vary.</p>
              {itinerary.warnings.length > 0 && <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 space-y-1" role="status">
                <p className="font-semibold">Trip planning notes</p>
                <ul className="list-disc pl-4 space-y-1">{itinerary.warnings.map((warning, index) => <li key={index}>{warning.message}</li>)}</ul>
              </div>}
            </> : <div className="text-sm text-slate-500" role="status">
              {!hasDestinations ? 'Select at least one destination to calculate your trip cost.'
                : !travelDate ? 'Select a travel date to calculate a seasonal estimate.'
                : currentEstimate?.status === 'error' ? currentEstimate.message : 'Calculating your trip on the server…'}
              {currentEstimate?.status === 'error' && <button type="button" className="ml-2 text-[#006A4E] underline" onClick={() => { setEstimateState(null); setRetryEstimate(n => n + 1); }}>Retry</button>}
            </div>}
          </div>

          {/* Manual Reorder Strip */}
          {selectedDestinations.length > 1 && (<div className="bg-white border border-slate-200 rounded-2xl p-5 no-print">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                Stop Order (Reorder Manually)
              </h3>
              <div className="space-y-2">
                {itinerary.orderedDestinations.map((stop, idx) => (<div key={stop.id} className="flex items-center justify-between px-3 py-2 bg-slate-50 rounded-xl text-xs">
                    <span className="font-semibold text-slate-800">
                      {idx + 1}. {stop.name}
                    </span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveDestination(idx, -1)} disabled={idx === 0} aria-label={`Move ${stop.name} up`} className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer">
                        <ArrowUp className="w-3.5 h-3.5"/>
                      </button>
                      <button type="button" onClick={() => moveDestination(idx, 1)} disabled={idx === itinerary.orderedDestinations.length - 1} aria-label={`Move ${stop.name} down`} className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer">
                        <ArrowDown className="w-3.5 h-3.5"/>
                      </button>
                    </div>
                  </div>))}
              </div>
            </div>)}

          {/* Day-by-Day Itinerary */}
          <div className="space-y-4">
            {estimateReady && itinerary.dayPlans.map((plan) => (<div key={plan.day} className="bg-white border border-slate-200 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-bold text-slate-900">{plan.title}</h3>
                  <span className="text-xs font-mono-tabular text-slate-500">
                    {plan.distanceKm} km · ~{plan.travelTimeHours} hrs travel · {plan.activeHours} hrs active
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-2">{plan.date}{plan.overloaded ? ' · Schedule may be unrealistic' : ''}{plan.legs.length ? ` · ${[...new Set(plan.legs.map(leg => leg.mode))].join(' / ')}` : ''}</p>
                {plan.stops.length === 0 ? (<p className="text-xs text-slate-500">
                    {plan.legs.length > 0 ? `Return journey to ${startLocation}.` : 'Leisure, local shopping and rest.'}
                  </p>) : (<ul className="space-y-2">
                    {plan.stops.map((s) => (<li key={s.id} className="text-sm text-slate-700 flex items-center justify-between py-1.5 border-b border-slate-100 last:border-none">
                        <span className="font-medium">{s.name}</span>
                        <span className="text-xs text-slate-500">{s.districtName}</span>
                      </li>))}
                  </ul>)}
              </div>))}
          </div>
        </div>
      </div>
    </div>);
};
