import React from 'react';
import { Language } from '../types';
import { PageRoute } from '../components/Navbar';

interface AboutPageProps {
  lang: Language;
  onNavigate: (page: PageRoute) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ lang, onNavigate }) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 pb-24 space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-5">
        <h1 className="text-3xl font-extrabold text-slate-900">
          {lang === 'bn' ? 'BanglaVoyage সম্পর্কে' : 'About BanglaVoyage'}
        </h1>
        <p className="text-base text-slate-700 leading-relaxed">
          BanglaVoyage is a comprehensive Bangladesh travel discovery and trip-planning platform
          designed to help travelers explore all 64 districts, uncover hidden natural wonders,
          check intercity train schedules, discover regional foods, and track their personal
          journey across Bangladesh.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
          <div>
            <div className="text-2xl font-extrabold font-mono-tabular text-[#006A4E]">64</div>
            <div className="text-xs text-slate-500">Districts Covered</div>
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono-tabular text-[#006A4E]">8</div>
            <div className="text-xs text-slate-500">Divisions</div>
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono-tabular text-[#006A4E]">50+</div>
            <div className="text-xs text-slate-500">Curated Destinations</div>
          </div>
        </div>
        <div className="pt-4">
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="px-5 py-2.5 bg-[#006A4E] text-white rounded-xl text-sm font-semibold hover:bg-[#00553E] cursor-pointer"
          >
            Start Exploring
          </button>
        </div>
      </div>
    </div>
  );
};
