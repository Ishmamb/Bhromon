import React, { useEffect, useState } from 'react';
import { Train as TrainIcon, Clock, Calendar } from 'lucide-react';
import { Train, Language } from '../types';

interface TrainsPageProps {
  lang: Language;
}

const STATIONS = [
  'All',
  'Dhaka',
  'Chattogram',
  'Cox’s Bazar',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Dinajpur',
  'Rangpur',
  'Mymensingh',
  'Bogura',
];

export const TrainsPage: React.FC<TrainsPageProps> = ({ lang }) => {
  const [fromStation, setFromStation] = useState('Dhaka');
  const [toStation, setToStation] = useState('All');
  const [travelDate, setTravelDate] = useState('2026-11-15');
  const [sortBy, setSortBy] = useState<'departure' | 'duration' | 'fare'>('departure');
  const [trains, setTrains] = useState<Train[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({
      from: fromStation,
      to: toStation,
      sort: sortBy,
    });
    fetch(`/api/trains?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (active) {
          setTrains(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fromStation, toStation, sortBy]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">
          {lang === 'bn' ? 'বাংলাদেশ রেলওয়ে ট্রেন অনুসন্ধান' : 'Bangladesh Railway Train Search'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Check intercity train schedules, departure times, weekly off days, and estimated fares (demo timetable data).
        </p>
      </div>

      {/* Search & Sort Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">From Station</label>
          <select
            value={fromStation}
            onChange={(e) => setFromStation(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
          >
            {STATIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">To Station</label>
          <select
            value={toStation}
            onChange={(e) => setToStation(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
          >
            {STATIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Travel Date</label>
          <input
            type="date"
            value={travelDate}
            onChange={(e) => setTravelDate(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Sort By</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'departure' | 'duration' | 'fare')}
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
          >
            <option value="departure">Earliest Departure</option>
            <option value="duration">Shortest Duration</option>
            <option value="fare">Lowest Fare</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-slate-200 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : trains.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <p className="text-sm text-slate-600">
            No direct trains found for this route. Try selecting "All" for destination.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {trains.map((tr) => {
            const hrs = Math.floor(tr.durationMins / 60);
            const mins = tr.durationMins % 60;
            return (
              <div
                key={tr.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-[#006A4E] transition-colors"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#006A4E]/10 text-[#006A4E] flex items-center justify-center shrink-0">
                    <TrainIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {lang === 'bn' ? tr.nameBn : tr.name}
                      </h3>
                      <span className="text-xs font-mono-tabular text-slate-500">#{tr.trainNumber}</span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {tr.fromStation} → {tr.toStation} · {tr.seatClasses}
                    </div>
                    <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>Weekly Off: {tr.weeklyOff}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-8 pt-3 md:pt-0 border-t md:border-none border-slate-100">
                  <div className="text-center">
                    <div className="text-base font-bold font-mono-tabular text-slate-900">
                      {tr.departureTime}
                    </div>
                    <div className="text-[11px] text-slate-500">{tr.fromStation}</div>
                  </div>

                  <div className="text-center text-xs text-slate-500">
                    <div className="flex items-center gap-1 justify-center font-mono-tabular">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {hrs}h {mins}m
                      </span>
                    </div>
                    <div className="w-16 h-px bg-slate-300 my-1 mx-auto" />
                  </div>

                  <div className="text-center">
                    <div className="text-base font-bold font-mono-tabular text-slate-900">
                      {tr.arrivalTime}
                    </div>
                    <div className="text-[11px] text-slate-500">{tr.toStation}</div>
                  </div>

                  <div className="text-right">
                    <div className="text-base font-extrabold font-mono-tabular text-[#006A4E]">
                      ৳{tr.fareBdt}
                    </div>
                    <div className="text-[11px] text-slate-400">Est. Fare</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
