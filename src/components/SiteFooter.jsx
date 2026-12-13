import React from 'react';
import { translations } from '../i18n/translations.js';

/**
 * The editorial footer.
 *
 * Uses the brand's green and cream language. Link groups point at existing
 * routes and in-page anchors only — nothing here leads to a missing page.
 */
export const SiteFooter = ({ lang, onNavigate }) => {
    const t = translations[lang];
    const isBn = lang === 'bn';
    const year = new Date().getFullYear();

    const exploreLinks = [
        { label: t.footerExploreDistricts, page: 'explore' },
        { label: t.footerExploreDestinations, page: 'explore' },
        { label: t.footerExploreFood, page: 'food' },
        { label: t.footerExploreMap, page: 'maps' },
    ];

    const seasonLinks = [
        { label: t.footerSeasonSummer, anchor: 'seasons' },
        { label: t.footerSeasonMonsoon, anchor: 'seasons' },
        { label: t.footerSeasonAutumn, anchor: 'seasons' },
        { label: t.footerSeasonLateAutumn, anchor: 'seasons' },
        { label: t.footerSeasonWinter, anchor: 'seasons' },
        { label: t.footerSeasonSpring, anchor: 'seasons' },
    ];

    const planLinks = [
        { label: t.footerPlanStart, page: 'planner' },
        { label: t.footerPlanSample, page: 'planner' },
        { label: t.footerPlanSaved, page: 'profile' },
    ];

    const goToAnchor = (anchor) => {
        const node = document.querySelector(`#${anchor}`);
        if (!node) return;
        const top = node.getBoundingClientRect().top + window.scrollY - 96;
        window.scrollTo({ top, behavior: 'smooth' });
    };

    return (
        <footer className="no-print border-t border-forest-800 bg-forest-950 text-cream-200">
            <div className="editorial-shell py-16 lg:py-20">
                <div className="grid grid-cols-2 gap-x-8 gap-y-12 md:grid-cols-3 lg:grid-cols-12 lg:gap-10">
                    {/* Brand */}
                    <div className="col-span-2 md:col-span-3 lg:col-span-4">
                        <button
                            type="button"
                            onClick={() => onNavigate('home')}
                            className="flex items-baseline gap-2.5 text-left cursor-pointer"
                        >
                            <span className="font-bn text-2xl font-bold text-cream-100">ভ্রমণ</span>
                            <span className="text-[0.7rem] uppercase tracking-[0.28em] text-gold-300">Bhromon</span>
                        </button>
                        <p className="mt-5 max-w-sm text-[0.875rem] leading-[1.85] text-cream-200/65">
                            {t.footerAbout}
                        </p>
                        <p className="mt-6 flex items-center gap-2.5 text-[0.72rem] uppercase tracking-[0.18em] text-cream-200/40">
                            <span aria-hidden="true" className="h-px w-6 bg-gold-500" />
                            {t.footerMadeIn}
                        </p>
                    </div>

                    {/* Link columns */}
                    <div className="lg:col-span-2">
                        <h3 className="eyebrow text-gold-300">{t.footerExploreTitle}</h3>
                        <ul className="mt-5 space-y-2.5">
                            {exploreLinks.map((link) => (
                                <li key={link.label}>
                                    <button
                                        type="button"
                                        onClick={() => onNavigate(link.page)}
                                        className="text-left text-[0.85rem] text-cream-200/70 transition-colors hover:text-gold-300 cursor-pointer"
                                    >
                                        {link.label}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="lg:col-span-2">
                        <h3 className="eyebrow text-gold-300">{t.footerSeasonsTitle}</h3>
                        <ul className="mt-5 space-y-2.5">
                            {seasonLinks.map((link) => (
                                <li key={link.label}>
                                    <button
                                        type="button"
                                        onClick={() => goToAnchor(link.anchor)}
                                        className="text-left text-[0.85rem] text-cream-200/70 transition-colors hover:text-gold-300 cursor-pointer"
                                    >
                                        {link.label}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="lg:col-span-2">
                        <h3 className="eyebrow text-gold-300">{t.footerPlanTitle}</h3>
                        <ul className="mt-5 space-y-2.5">
                            {planLinks.map((link) => (
                                <li key={link.label}>
                                    <button
                                        type="button"
                                        onClick={() => onNavigate(link.page)}
                                        className="text-left text-[0.85rem] text-cream-200/70 transition-colors hover:text-gold-300 cursor-pointer"
                                    >
                                        {link.label}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="lg:col-span-2">
                        <h3 className="eyebrow text-gold-300">{t.footerCompanyTitle}</h3>
                        <ul className="mt-5 space-y-2.5">
                            <li>
                                <a
                                    href="/public/photo-credits.html"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[0.85rem] text-cream-200/70 transition-colors hover:text-gold-300"
                                >
                                    {t.footerPhotoCredits}
                                </a>
                            </li>
                            <li>
                                <a
                                    href="/public/food-photo-credits.html"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[0.85rem] text-cream-200/70 transition-colors hover:text-gold-300"
                                >
                                    {t.footerPhotoCredits}
                                </a>
                            </li>
                            <li>
                                <button
                                    type="button"
                                    onClick={() => onNavigate('profile')}
                                    className="text-left text-[0.85rem] text-cream-200/70 transition-colors hover:text-gold-300 cursor-pointer"
                                >
                                    {t.footerCompanyAbout}
                                </button>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Bottom rule */}
                <div className="mt-14 flex flex-col gap-4 border-t border-cream-100/12 pt-7 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-[0.75rem] text-cream-200/45">
                        © {year} {isBn ? 'ভ্রমণ' : 'Bhromon'}. {t.footerRights}
                    </p>
                    <p className="text-[0.75rem] text-cream-200/45">
                        {t.galleryCredit}
                    </p>
                </div>
            </div>
        </footer>
    );
};
