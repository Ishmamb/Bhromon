import React, { useState, useMemo } from 'react';
import { X } from 'lucide-react';
import { Article, Language } from '../types';
import { SafeImage } from '../components/SafeImage';

interface ArticlesPageProps {
  lang: Language;
  articles: Article[];
}

const ARTICLE_CATEGORIES = [
  'All',
  'Travel Guide',
  'Budget Travel',
  'Food',
  'Adventure',
  'Culture',
  'Transportation',
];

export const ArticlesPage: React.FC<ArticlesPageProps> = ({ lang, articles }) => {
  const [selectedCat, setSelectedCat] = useState('All');
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);

  const filtered = useMemo(() => {
    if (selectedCat === 'All') return articles;
    return articles.filter((a) => a.category === selectedCat);
  }, [articles, selectedCat]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">
          {lang === 'bn' ? 'ভ্রমণ গল্প ও গাইড' : 'Travel Stories & Guides'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          In-depth travel guides, budget tips, food trails, and railway stories across Bangladesh.
        </p>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {ARTICLE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCat(cat)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCat === cat
                ? 'bg-[#006A4E] text-white'
                : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {filtered.map((art) => (
          <article
            key={art.id}
            onClick={() => setActiveArticle(art)}
            className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-md transition-shadow cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[16/9] bg-slate-100">
                <SafeImage src={art.coverImage} alt={art.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-5">
                <div className="text-xs text-slate-500 mb-1.5">
                  <span className="text-[#006A4E] font-semibold">{art.category}</span> · {art.readingTime} min read
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  {lang === 'bn' ? art.titleBn : art.title}
                </h3>
                <p className="text-xs text-slate-600 line-clamp-3">{art.excerpt}</p>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>By {art.author}</span>
              <span>{art.createdAt}</span>
            </div>
          </article>
        ))}
      </div>

      {activeArticle && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-2xl w-full rounded-2xl overflow-hidden shadow-xl max-h-[85vh] flex flex-col">
            <div className="relative h-56 bg-slate-100 shrink-0">
              <SafeImage
                src={activeArticle.coverImage}
                alt={activeArticle.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Close article"
                className="absolute top-3 right-3 p-2 bg-white/90 rounded-full text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="text-xs text-[#006A4E] font-semibold">
                {activeArticle.category} · {activeArticle.readingTime} min read · By {activeArticle.author}
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                {lang === 'bn' ? activeArticle.titleBn : activeArticle.title}
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {activeArticle.content}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
