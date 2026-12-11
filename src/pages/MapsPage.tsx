import React, { useState, useMemo } from 'react';
import { Download, Check } from 'lucide-react';
import { Division, District, Destination, Language, User } from '../types';
import { LeafletMap } from '../components/LeafletMap';
import { calculateTravelStats } from '../utils/tripOptimizer';
import { PageRoute } from '../components/Navbar';

interface MapsPageProps {
  lang: Language;
  divisions: Division[];
  districts: District[];
  destinations: Destination[];
  user: User | null;
  onToggleVisitedDistrict: (districtId: string) => void;
  onNavigate: (page: PageRoute, param?: string) => void;
}

export const MapsPage: React.FC<MapsPageProps> = ({
  lang,
  divisions,
  districts,
  destinations,
  user,
  onToggleVisitedDistrict,
  onNavigate,
}) => {
  const [tab, setTab] = useState<'explore_map' | 'bd_tracker'>('explore_map');
  const [selectedDiv, setSelectedDiv] = useState('all');
  const [selectedCat, setSelectedCat] = useState('All');
  const filteredDestinations = useMemo(() => {
    return destinations.filter((d) => {
      if (selectedDiv !== 'all' && d.divisionId !== selectedDiv) return false;
      if (selectedCat !== 'All' && d.category !== selectedCat) return false;
      return true;
    });
  }, [destinations, selectedDiv, selectedCat]);

  const visitedDistrictIds = user?.visitedDistrictIds || [];
  const bdStats = useMemo(
    () => calculateTravelStats(visitedDistrictIds, districts),
    [visitedDistrictIds, districts]
  );

  const downloadMapSummaryPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#006A4E';
    ctx.fillRect(0, 0, 900, 480);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText('BanglaVoyage — My Travel Map', 48, 76);

    ctx.font = '22px sans-serif';
    ctx.fillStyle = '#D1FAE5';
    ctx.fillText(`Traveler: ${user?.name || 'Guest Explorer'}`, 48, 124);

    ctx.font = 'bold 48px monospace';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${bdStats.visitedCount} / ${bdStats.totalCount} Districts (${bdStats.percentage}%)`, 48, 210);

    ctx.font = '24px sans-serif';
    ctx.fillText(`Divisions Completed: ${bdStats.divisionsCompleted} / ${bdStats.totalDivisions}`, 48, 265);
    ctx.fillText(`Districts remaining: ${bdStats.totalCount - bdStats.visitedCount}`, 48, 310);

    ctx.fillStyle = '#F42A41';
    ctx.beginPath();
    ctx.arc(780, 240, 70, 0, Math.PI * 2);
    ctx.fill();

    const link = document.createElement('a');
    link.download = 'banglavoyage-travel-map.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            {lang === 'bn' ? 'ইন্টারেক্টিভ ভ্রমণ মানচিত্র' : 'Interactive Travel Maps'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Explore destinations on OpenStreetMap and track your progress across all 64 districts of Bangladesh.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setTab('explore_map')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
              tab === 'explore_map' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Bangladesh Map
          </button>
          <button
            type="button"
            onClick={() => setTab('bd_tracker')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
              tab === 'bd_tracker' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            64 Districts Tracker
          </button>

        </div>
      </div>

      {/* Tab 1: Interactive Bangladesh Destination Map */}
      {tab === 'explore_map' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedDiv}
              onChange={(e) => setSelectedDiv(e.target.value)}
              aria-label="Filter by division"
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold"
            >
              <option value="all">All Divisions</option>
              {divisions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
              aria-label="Filter by category"
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold"
            >
              {['All', 'Beach', 'Hill', 'Forest', 'Waterfall', 'Lake', 'Historical', 'Religious', 'Archaeological'].map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>

            <span className="text-xs text-slate-500 font-mono-tabular">
              Showing {filteredDestinations.length} destinations
            </span>
          </div>

          <LeafletMap
            center={[23.685, 90.3563]}
            zoom={7}
            heightClass="h-[520px]"
            markers={filteredDestinations.map((d) => ({
              id: d.id,
              lat: d.lat,
              lng: d.lng,
              title: d.name,
              subtitle: `${d.category} · ${d.districtName}`,
              onClick: () => onNavigate('destination', d.id),
            }))}
          />
        </div>
      )}

      {/* Tab 2: 64 Districts Visited Tracker */}
      {tab === 'bd_tracker' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#006A4E]">Bangladesh Progress</div>
              <div className="text-2xl font-extrabold font-mono-tabular text-slate-900 mt-0.5">
                Bangladesh: {bdStats.visitedCount} / {bdStats.totalCount} districts visited ({bdStats.percentage}%)
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Divisions completed: {bdStats.divisionsCompleted} / {bdStats.totalDivisions}
              </div>
            </div>

            <button
              type="button"
              onClick={downloadMapSummaryPng}
              className="px-4 py-2.5 bg-[#006A4E] text-white rounded-xl text-xs font-semibold hover:bg-[#00553E] flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download PNG</span>
            </button>
          </div>

          <LeafletMap
            center={[23.685, 90.3563]}
            zoom={7}
            heightClass="h-[420px]"
            markers={districts.map((d) => ({
              id: d.id,
              lat: d.lat,
              lng: d.lng,
              title: d.name,
              subtitle: visitedDistrictIds.includes(d.id) ? 'Visited' : 'Not visited yet',
              visited: visitedDistrictIds.includes(d.id),
              onClick: () => onToggleVisitedDistrict(d.id),
            }))}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {districts.map((d) => {
              const visited = visitedDistrictIds.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onToggleVisitedDistrict(d.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border text-left flex items-center justify-between cursor-pointer ${
                    visited
                      ? 'bg-[#006A4E] text-white border-[#006A4E]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#006A4E]'
                  }`}
                >
                  <span className="truncate">{d.name}</span>
                  {visited && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
};
