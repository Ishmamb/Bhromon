import React, { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, Calendar, Clock, Hotel, Utensils, ShieldAlert, Train } from 'lucide-react';
import { Destination, District, Language, User } from '../types';
import { translations } from '../i18n/translations';
import { SafeImage } from '../components/SafeImage';
import { LeafletMap } from '../components/LeafletMap';
import { PageRoute } from '../components/Navbar';

interface DestinationDetailPageProps {
  destinationId: string;
  lang: Language;
  user: User | null;
  onToggleSave: (destinationId: string) => void;
  onNavigate: (page: PageRoute, param?: string) => void;
}

interface DestinationDetailData extends Destination {
  district?: District;
}

export const DestinationDetailPage: React.FC<DestinationDetailPageProps> = ({
  destinationId,
  lang,
  user,
  onToggleSave,
  onNavigate,
}) => {
  const t = translations[lang];
  const [data, setData] = useState<DestinationDetailData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/destinations/${destinationId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active) {
          setData(d);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [destinationId]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-80 bg-slate-200 animate-pulse rounded-2xl mb-6" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-slate-600 mb-4">Destination not found.</p>
        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="px-4 py-2 bg-[#006A4E] text-white rounded-lg text-sm font-semibold"
        >
          Back to Explore
        </button>
      </div>
    );
  }

  const isSaved = user?.savedDestinationIds.includes(data.id) || false;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('explore')}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#006A4E] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Explore</span>
      </button>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="aspect-[16/9] w-full bg-slate-100">
          <SafeImage src={data.imageUrl} alt={data.name} className="w-full h-full object-cover" />
        </div>
        <div className="px-4 pt-2 text-xs text-slate-500">
          <a href={`/public/photo-credits.html#${data.id}`} target="_blank" rel="noreferrer" className="underline hover:text-[#006A4E]">
            {lang === 'bn' ? 'ছবির উৎস' : 'Photo source and credit'}
          </a>
        </div>
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500 mb-1">
                <span className="text-[#006A4E] font-semibold">{data.category}</span>
                {data.district && (
                  <>
                    {' · '}
                    <button
                      type="button"
                      onClick={() => onNavigate('district', data.district!.id)}
                      className="hover:underline font-medium text-slate-700 cursor-pointer"
                    >
                      {lang === 'bn' ? data.district.nameBn : data.district.name}
                    </button>
                  </>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {lang === 'bn' ? data.nameBn : data.name}
              </h1>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onToggleSave(data.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  isSaved
                    ? 'bg-[#006A4E] text-white border-[#006A4E]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#006A4E]'
                }`}
              >
                <Bookmark className="w-4 h-4" />
                <span>{isSaved ? t.saved : t.savePlace}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="px-4 py-2 bg-[#F42A41] text-white rounded-xl text-xs font-semibold hover:bg-[#d91e34] transition-colors cursor-pointer"
              >
                {t.planTripBtn}
              </button>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
            {lang === 'bn' ? data.descriptionBn : data.description}
          </p>

          {/* Key Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
            <div>
              <div className="text-xs text-slate-500">Estimated Cost</div>
              <div className="text-base font-bold font-mono-tabular text-slate-900 mt-0.5">
                ৳{data.estimatedCostBdt.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Entry Fee</div>
              <div className="text-base font-bold font-mono-tabular text-slate-900 mt-0.5">
                {data.entryFeeBdt > 0 ? `৳${data.entryFeeBdt}` : 'Free'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Best Time</div>
              <div className="text-sm font-semibold text-slate-800 mt-0.5">{data.bestTime}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Opening Hours</div>
              <div className="text-sm font-semibold text-slate-800 mt-0.5">{data.openingHours}</div>
            </div>
          </div>

          {/* Logistics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 text-sm">
            <div className="flex items-start gap-3">
              <Hotel className="w-4 h-4 text-[#006A4E] mt-1 shrink-0" />
              <div>
                <div className="font-semibold text-slate-900">Nearby Hotels</div>
                <div className="text-slate-600 mt-0.5">{data.nearbyHotels}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Utensils className="w-4 h-4 text-[#006A4E] mt-1 shrink-0" />
              <div>
                <div className="font-semibold text-slate-900">Nearby Restaurants</div>
                <div className="text-slate-600 mt-0.5">{data.nearbyRestaurants}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Train className="w-4 h-4 text-[#006A4E] mt-1 shrink-0" />
              <div>
                <div className="font-semibold text-slate-900">Transportation</div>
                <div className="text-slate-600 mt-0.5">{data.transportInfo}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-4 h-4 text-[#F42A41] mt-1 shrink-0" />
              <div>
                <div className="font-semibold text-slate-900">Safety Notes</div>
                <div className="text-slate-600 mt-0.5">{data.safetyNotes}</div>
              </div>
            </div>
          </div>

          {/* Map */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Location on Map</h3>
            <LeafletMap
              center={[data.lat, data.lng]}
              zoom={12}
              heightClass="h-64"
              markers={[{ id: data.id, lat: data.lat, lng: data.lng, title: data.name }]}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
