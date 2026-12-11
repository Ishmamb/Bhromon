import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, MapPin, Phone, Train, Hotel, Calendar } from 'lucide-react';
import { District, Destination, FoodProduct, Division, Language, User } from '../types';
import { translations } from '../i18n/translations';
import { SafeImage } from '../components/SafeImage';
import { LeafletMap } from '../components/LeafletMap';
import { PageRoute } from '../components/Navbar';

interface DistrictDetailPageProps {
  districtId: string;
  lang: Language;
  user: User | null;
  onToggleVisited: (districtId: string) => void;
  onNavigate: (page: PageRoute, param?: string) => void;
}

interface DistrictDetailData extends District {
  division?: Division;
  destinations: Destination[];
  foods: FoodProduct[];
  nearby: District[];
}

export const DistrictDetailPage: React.FC<DistrictDetailPageProps> = ({
  districtId,
  lang,
  user,
  onToggleVisited,
  onNavigate,
}) => {
  const t = translations[lang];
  const [data, setData] = useState<DistrictDetailData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/districts/${districtId}`)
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
  }, [districtId]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-64 bg-slate-200 animate-pulse rounded-2xl mb-6" />
        <div className="h-8 w-64 bg-slate-200 animate-pulse rounded-lg" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-slate-600 mb-4">District not found.</p>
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

  const isVisited = user?.visitedDistrictIds.includes(data.id) || false;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-10">
      {/* Breadcrumb */}
      <button
        type="button"
        onClick={() => onNavigate('explore')}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#006A4E] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to 64 Districts</span>
      </button>

      <a href={`/public/photo-credits.html#${data.id}`} target="_blank" rel="noreferrer" className="text-xs text-slate-500 underline hover:text-[#006A4E]">
        {lang === 'bn' ? 'জেলার ছবির উৎস' : 'District photo source and credit'}
      </a>

      {/* Hero Banner */}
      <div className="relative h-72 sm:h-96 rounded-2xl overflow-hidden bg-slate-900">
        <SafeImage src={data.imageUrl} alt={data.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
        <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
          <div>
            <div className="text-xs font-medium text-emerald-300 mb-1">
              {lang === 'bn' ? data.division?.nameBn : data.division?.name} Division
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold">
              {lang === 'bn' ? data.nameBn : data.name}
            </h1>
            <p className="text-sm text-slate-200 mt-1">
              {lang === 'bn' ? data.mainAttractionBn : data.mainAttraction}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToggleVisited(data.id)}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors self-start sm:self-auto cursor-pointer ${
              isVisited
                ? 'bg-[#006A4E] text-white'
                : 'bg-white text-slate-900 hover:bg-emerald-50'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isVisited ? t.visited : t.markVisited}</span>
          </button>
        </div>
      </div>

      {/* About & Practical Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-3">
              About {lang === 'bn' ? data.nameBn : data.name}
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {lang === 'bn' ? data.aboutBn : data.about}
            </p>
          </div>

          {/* Destinations in this District */}
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              Tourist Destinations ({data.destinations.length})
            </h2>
            {data.destinations.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-sm text-slate-500">
                Explore nearby districts or add destinations via Admin Panel.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {data.destinations.map((dest) => (
                  <article
                    key={dest.id}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[16/10] bg-slate-100">
                        <SafeImage
                          src={dest.imageUrl}
                          alt={dest.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4">
                        <div className="text-xs text-[#006A4E] font-medium mb-1">{dest.category}</div>
                        <h3 className="text-base font-bold text-slate-900">
                          {lang === 'bn' ? dest.nameBn : dest.name}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                          {lang === 'bn' ? dest.descriptionBn : dest.description}
                        </p>
                      </div>
                    </div>
                    <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="font-mono-tabular text-slate-600">
                        Est. ৳{dest.estimatedCostBdt.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('destination', dest.id)}
                        className="font-semibold text-[#006A4E] hover:underline cursor-pointer"
                      >
                        {t.viewGuide} →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Famous Food */}
          {data.foods.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-4">Famous Food & Local Products</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {data.foods.map((food) => (
                  <div
                    key={food.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3"
                  >
                    <SafeImage
                      src={food.imageUrl}
                      compact
                      alt={food.name}
                      className="w-14 h-14 rounded-lg object-cover shrink-0"
                    />
                    <div>
                      <div className="text-xs text-[#006A4E] font-medium">{food.type}</div>
                      <div className="text-sm font-bold text-slate-900">
                        {lang === 'bn' ? food.nameBn : food.name}
                      </div>
                      <div className="text-xs text-slate-500 line-clamp-1">{food.description}</div>
                      {food.imageUrl.includes('photoContext=') && <p className="text-[10px] text-slate-500">{food.imageUrl.includes('photoContext=related') ? 'Related image' : 'Representative image'}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Travel Logistics & Map */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 text-sm">
            <h3 className="font-bold text-slate-900 text-base">Travel Information</h3>
            <div className="flex items-start gap-3">
              <Calendar className="w-4 h-4 text-[#006A4E] mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-slate-500">Best Time to Visit</div>
                <div className="text-slate-800">{data.bestTime}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Train className="w-4 h-4 text-[#006A4E] mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-slate-500">How to Reach</div>
                <div className="text-slate-800">{data.howToReach}</div>
                <div className="text-xs text-slate-500 mt-0.5">{data.transportCost}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Hotel className="w-4 h-4 text-[#006A4E] mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-slate-500">Accommodation</div>
                <div className="text-slate-800">{data.accommodation}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#F42A41] mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-slate-500">Emergency Contact</div>
                <div className="text-slate-800">{data.emergency}</div>
              </div>
            </div>
          </div>

          {/* Interactive Map */}
          <div className="space-y-2">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#006A4E]" />
              <span>District Map</span>
            </h3>
            <LeafletMap
              center={[data.lat, data.lng]}
              zoom={10}
              heightClass="h-64"
              markers={[
                { id: data.id, lat: data.lat, lng: data.lng, title: data.name, visited: isVisited },
                ...data.destinations.map((d) => ({
                  id: d.id,
                  lat: d.lat,
                  lng: d.lng,
                  title: d.name,
                  subtitle: d.category,
                })),
              ]}
            />
          </div>

          {/* Nearby Districts */}
          {data.nearby.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <h3 className="font-bold text-slate-900 text-sm mb-3">Nearby Districts</h3>
              <div className="flex flex-wrap gap-2">
                {data.nearby.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onNavigate('district', n.id)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-800 rounded-lg text-xs font-medium cursor-pointer"
                  >
                    {lang === 'bn' ? n.nameBn : n.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
