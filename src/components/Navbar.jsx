import React, { useEffect, useRef, useState } from 'react';
import { Search, Compass, Map, Train, Utensils, User as UserIcon, X, Shield, Menu, Calendar } from 'lucide-react';
import { translations } from '../i18n/translations.js';
import { useScrolled } from './Editorial.jsx';

/**
 * The masthead.
 *
 * Sits transparently over the hero while the page is at the top, then
 * transitions to a solid forest bar once the visitor scrolls. On inner
 * pages it is solid from the start.
 *
 * Desktop: wordmark left, section links centre, utilities right.
 * Mobile: wordmark left, search and a drawer trigger right.
 */
export const Navbar = ({ currentPage, onNavigate, lang, onToggleLang, user, overlay = false, }) => {
    const t = translations[lang];
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState(null);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const scrolled = useScrolled(48);
    const isHome = currentPage === 'home';
    const transparent = overlay && isHome && !scrolled;
    const drawerRef = useRef(null);
    const searchInputRef = useRef(null);

    /* ---------- Global search ---------- */
    useEffect(() => {
        if (!searchOpen || !searchQuery.trim()) {
            setSearchResults(null);
            return;
        }
        const timer = setTimeout(async () => {
            try {
                const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery.trim())}`);
                if (res.ok) {
                    setSearchResults(await res.json());
                }
            }
            catch {
                // ignore
            }
        }, 200);
        return () => clearTimeout(timer);
    }, [searchQuery, searchOpen]);

    useEffect(() => {
        if (searchOpen) searchInputRef.current?.focus();
    }, [searchOpen]);

    /* ---------- Mobile drawer ---------- */
    useEffect(() => {
        if (!drawerOpen) return undefined;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') setDrawerOpen(false);
        };
        document.addEventListener('keydown', onKeyDown);
        // Prevent the page behind the drawer from scrolling.
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previous;
        };
    }, [drawerOpen]);

    const isLight = transparent;

    /* ---------- Section links ---------- */
    // Each entry resolves to an existing route, or an in-page anchor on the
    // landing page. Nothing here points at a page that does not exist.
    const sectionLinks = [
        { label: t.navHome, target: { page: 'home' } },
        { label: t.navExplore, target: { page: 'explore' } },
        { label: t.navDestinations, target: { anchor: 'destinations' } },
        { label: t.navSeasons, target: { anchor: 'seasons' } },
        { label: t.navExperiences, target: { anchor: 'experiences' } },
        { label: t.navPlanner, target: { page: 'planner' } },
    ];

    const handleSection = (target) => {
        setDrawerOpen(false);
        if (target.page) {
            onNavigate(target.page);
            return;
        }
        // Anchor targets only exist on the landing page.
        if (!isHome) {
            onNavigate('home');
            // Wait for the landing page to mount before scrolling.
            window.setTimeout(() => {
                const node = document.querySelector(`#${target.anchor}`);
                if (!node) return;
                window.scrollTo({ top: node.getBoundingClientRect().top + window.scrollY - 96, behavior: 'smooth' });
            }, 120);
            return;
        }
        const node = document.querySelector(`#${target.anchor}`);
        if (!node) return;
        window.scrollTo({ top: node.getBoundingClientRect().top + window.scrollY - 96, behavior: 'smooth' });
    };

    const linkColor = (target) => {
        if (target.page && target.page === currentPage) {
            return isLight ? 'text-gold-300' : 'text-gold-700';
        }
        return isLight ? 'text-cream-100/80 hover:text-cream-100' : 'text-charcoal-600 hover:text-forest-800';
    };

    return (
        <>
            <header
                className={`no-print fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
                    transparent
                        ? 'bg-transparent'
                        : 'border-b border-charcoal-800/10 bg-cream-50/95 backdrop-blur-md'
                }`}
            >
                <div className="editorial-shell flex h-[68px] items-center justify-between gap-3 lg:h-[76px] xl:gap-8">
                    {/* Wordmark */}
                    <button
                        type="button"
                        onClick={() => onNavigate('home')}
                        className="flex shrink-0 items-baseline gap-2.5 whitespace-nowrap text-left cursor-pointer"
                    >
                        <span className={`font-bn text-xl font-bold leading-none sm:text-2xl ${isLight ? 'text-cream-100' : 'text-forest-900'}`}>
                            ভ্রমণ
                        </span>
                        <span className={`hidden text-[0.62rem] uppercase tracking-[0.28em] sm:inline ${isLight ? 'text-gold-300' : 'text-gold-700'}`}>
                            Bhromon
                        </span>
                    </button>

                    {/* Centre navigation */}
                    <nav
                        aria-label="Primary"
                        className="hidden items-center gap-5 xl:flex 2xl:gap-7"
                    >
                        {sectionLinks.map((link) => (
                            <button
                                key={link.label}
                                type="button"
                                onClick={() => handleSection(link.target)}
                                className={`link-rule whitespace-nowrap text-[0.78rem] font-medium tracking-wide transition-colors duration-300 cursor-pointer ${linkColor(link.target)}`}
                            >
                                {link.label}
                            </button>
                        ))}
                    </nav>

                    {/* Utilities */}
                    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                        <button
                            type="button"
                            onClick={() => setSearchOpen(true)}
                            aria-label="Global Search"
                            className={`p-2 transition-colors duration-300 cursor-pointer ${
                                isLight ? 'text-cream-100/80 hover:text-gold-300' : 'text-charcoal-600 hover:text-forest-800'
                            }`}
                        >
                            <Search className="h-[1.05rem] w-[1.05rem]" />
                        </button>

                        <button
                            type="button"
                            onClick={() => onToggleLang(lang === 'en' ? 'bn' : 'en')}
                            aria-label="Switch Language"
                            className={`border px-2.5 py-1.5 text-[0.7rem] font-semibold tracking-wide transition-colors duration-300 whitespace-nowrap cursor-pointer ${
                                isLight
                                    ? 'border-cream-100/30 text-cream-100/85 hover:border-cream-100/60 hover:text-cream-100'
                                    : 'border-charcoal-800/20 text-charcoal-600 hover:border-forest-700 hover:text-forest-800'
                            }`}
                        >
                            {lang === 'en' ? 'বাংলা' : 'EN'}
                        </button>

                        <button
                            type="button"
                            onClick={() => onNavigate('profile')}
                            className={`hidden px-4 py-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.1em] transition-colors duration-300 whitespace-nowrap cursor-pointer sm:inline-flex ${
                                isLight
                                    ? 'bg-gold-500 text-forest-950 hover:bg-gold-300'
                                    : 'bg-forest-900 text-cream-100 hover:bg-forest-700'
                            }`}
                        >
                            {user ? user.name.split(' ')[0] : t.navGetStarted}
                        </button>

                        {/* Mobile drawer trigger */}
                        <button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            aria-label={t.navOpenMenu}
                            aria-expanded={drawerOpen}
                            className={`p-2 transition-colors duration-300 lg:hidden cursor-pointer ${
                                isLight ? 'text-cream-100/85 hover:text-gold-300' : 'text-charcoal-700 hover:text-forest-800'
                            }`}
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                    </div>
                </div>
            </header>

            {/* Admin bar */}
            {user?.role === 'ADMIN' && (
                <div className="no-print fixed inset-x-0 top-[68px] z-40 border-b border-emerald-100 bg-emerald-50 lg:top-[76px]">
                    <div className="editorial-shell flex items-center justify-between gap-3 py-2 text-xs text-[#006A4E]">
                        <button
                            type="button"
                            onClick={() => onNavigate('admin')}
                            aria-current={currentPage === 'admin' ? 'page' : undefined}
                            className="flex items-center gap-2 rounded-lg bg-[#006A4E] px-3 py-2 font-semibold whitespace-nowrap cursor-pointer text-white transition-colors hover:bg-[#00493a]"
                        >
                            <Shield className="h-4 w-4" />
                            <span>{lang === 'bn' ? 'অ্যাডমিন ড্যাশবোর্ড' : 'Admin Dashboard'}</span>
                        </button>
                        <span className="hidden font-medium sm:inline">
                            {lang === 'bn' ? 'অ্যাডমিন হিসেবে লগইন করেছেন' : 'Signed in as administrator'}
                        </span>
                    </div>
                </div>
            )}

            {/* Mobile drawer */}
            {drawerOpen && (
                <div className="no-print fixed inset-0 z-[60] lg:hidden">
                    <button
                        type="button"
                        aria-label={t.navClose}
                        onClick={() => setDrawerOpen(false)}
                        className="absolute inset-0 bg-forest-950/55 backdrop-blur-[2px]"
                    />
                    <div
                        ref={drawerRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label={t.navMenu}
                        className="absolute inset-y-0 right-0 flex w-[86%] max-w-sm flex-col bg-forest-950"
                    >
                        <div className="flex items-center justify-between border-b border-cream-100/12 px-6 py-5">
                            <span className="flex items-baseline gap-2.5">
                                <span className="font-bn text-xl font-bold text-cream-100">ভ্রমণ</span>
                                <span className="text-[0.6rem] uppercase tracking-[0.28em] text-gold-300">Bhromon</span>
                            </span>
                            <button
                                type="button"
                                onClick={() => setDrawerOpen(false)}
                                aria-label={t.navClose}
                                className="p-1.5 text-cream-200/70 transition-colors hover:text-gold-300 cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-6 py-6">
                            <ul className="space-y-1">
                                {sectionLinks.map((link) => (
                                    <li key={link.label}>
                                        <button
                                            type="button"
                                            onClick={() => handleSection(link.target)}
                                            className="w-full border-b border-cream-100/8 py-3.5 text-left text-[1.05rem] text-cream-100 transition-colors hover:text-gold-300 cursor-pointer"
                                        >
                                            {link.label}
                                        </button>
                                    </li>
                                ))}
                            </ul>

                            <div className="mt-8 grid grid-cols-2 gap-2">
                                {[
                                    { label: t.navMaps, page: 'maps', icon: Map },
                                    { label: t.navFood, page: 'food', icon: Utensils },
                                    { label: t.navProfile, page: 'profile', icon: UserIcon },
                                    { label: t.navDistricts, page: 'explore', icon: Compass },
                                ].map((item) => {
                                    const Icon = item.icon;
                                    return (
                                        <button
                                            key={item.label}
                                            type="button"
                                            onClick={() => {
                                                setDrawerOpen(false);
                                                onNavigate(item.page);
                                            }}
                                            className="flex items-center gap-2.5 border border-cream-100/15 px-3 py-2.5 text-left text-[0.8rem] text-cream-200/80 transition-colors hover:border-gold-500 hover:text-gold-300 cursor-pointer"
                                        >
                                            <Icon className="h-4 w-4 shrink-0" />
                                            {item.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </nav>

                        <div className="border-t border-cream-100/12 px-6 py-5">
                            <button
                                type="button"
                                onClick={() => {
                                    setDrawerOpen(false);
                                    onNavigate('profile');
                                }}
                                className="btn-editorial btn-editorial--gold w-full justify-center"
                            >
                                {user ? user.name.split(' ')[0] : t.navGetStarted}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Mobile bottom navigation */}
            <nav
                aria-label="Mobile Navigation"
                className="no-print fixed inset-x-0 bottom-0 z-40 flex h-14 items-center justify-around border-t border-charcoal-800/10 bg-cream-50/97 px-2 backdrop-blur-md lg:hidden"
            >
                <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className={`flex flex-col items-center justify-center text-[11px] font-medium transition-colors ${currentPage === 'home' ? 'text-forest-900' : 'text-charcoal-400'}`}
                >
                    <Compass className="mb-0.5 h-4 w-4" />
                    <span>{t.navHome}</span>
                </button>
                <button
                    type="button"
                    onClick={() => onNavigate('explore')}
                    className={`flex flex-col items-center justify-center text-[11px] font-medium transition-colors ${currentPage === 'explore' ? 'text-forest-900' : 'text-charcoal-400'}`}
                >
                    <Map className="mb-0.5 h-4 w-4" />
                    <span>{t.navExplore}</span>
                </button>
                <button
                    type="button"
                    onClick={() => onNavigate('planner')}
                    className={`flex flex-col items-center justify-center text-[11px] font-medium transition-colors ${currentPage === 'planner' ? 'text-forest-900' : 'text-charcoal-400'}`}
                >
                    <Calendar className="mb-0.5 h-4 w-4" />
                    <span>{t.navPlanner}</span>
                </button>
                <button
                    type="button"
                    onClick={() => onNavigate('food')}
                    className={`flex flex-col items-center justify-center text-[11px] font-medium transition-colors ${currentPage === 'food' ? 'text-forest-900' : 'text-charcoal-400'}`}
                >
                    <Utensils className="mb-0.5 h-4 w-4" />
                    <span>{t.navFood}</span>
                </button>
                <button
                    type="button"
                    onClick={() => onNavigate('profile')}
                    className={`flex flex-col items-center justify-center text-[11px] font-medium transition-colors ${currentPage === 'profile' ? 'text-forest-900' : 'text-charcoal-400'}`}
                >
                    <UserIcon className="mb-0.5 h-4 w-4" />
                    <span>{t.navProfile}</span>
                </button>
            </nav>

            {/* Global search modal */}
            {searchOpen && (
                <div
                    className="fixed inset-0 z-[70] flex items-start justify-center bg-forest-950/60 px-4 pt-20 backdrop-blur-[2px]"
                    onClick={() => setSearchOpen(false)}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label={t.searchPrompt}
                        onClick={(event) => event.stopPropagation()}
                        className="w-full max-w-2xl overflow-hidden border border-charcoal-800/10 bg-cream-50 shadow-[0_24px_70px_-20px_rgba(10,42,34,0.55)]"
                    >
                        <div className="flex items-center gap-3 border-b border-charcoal-800/10 px-4 py-3.5">
                            <Search className="h-5 w-5 text-forest-700" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={t.searchPlaceholder}
                                className="w-full bg-transparent text-sm text-charcoal-900 placeholder:text-charcoal-400 focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => setSearchOpen(false)}
                                aria-label="Close search"
                                className="p-1 text-charcoal-400 hover:text-charcoal-800 cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="max-h-96 space-y-4 overflow-y-auto p-4">
                            {!searchQuery.trim() && (
                                <p className="py-6 text-center text-xs text-charcoal-400">
                                    {lang === 'bn'
                                        ? '“সিলেট”, “কক্সবাজার” বা “রোশমালাই” খুঁজুন...'
                                        : 'Try searching for “Sylhet”, “Cox’s Bazar”, or “Roshmalai”...'}
                                </p>
                            )}

                            {searchResults && (
                                <>
                                    {searchResults.districts.length > 0 && (
                                        <div>
                                            <h4 className="eyebrow mb-2 text-charcoal-400">
                                                {lang === 'bn' ? 'জেলা' : 'Districts'}
                                            </h4>
                                            <div className="grid grid-cols-2 gap-2">
                                                {searchResults.districts.map((d) => (
                                                    <button
                                                        key={d.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setSearchOpen(false);
                                                            onNavigate('district', d.id);
                                                        }}
                                                        className="px-3 py-2 text-left text-sm font-medium text-charcoal-800 transition-colors hover:bg-forest-50 cursor-pointer"
                                                    >
                                                        {lang === 'bn' ? d.nameBn : d.name}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {searchResults.destinations.length > 0 && (
                                        <div>
                                            <h4 className="eyebrow mb-2 text-charcoal-400">
                                                {lang === 'bn' ? 'দর্শনীয় স্থান' : 'Destinations'}
                                            </h4>
                                            <div className="space-y-1">
                                                {searchResults.destinations.map((dest) => (
                                                    <button
                                                        key={dest.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setSearchOpen(false);
                                                            onNavigate('destination', dest.id);
                                                        }}
                                                        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-forest-50 cursor-pointer"
                                                    >
                                                        <span className="font-medium text-charcoal-800">
                                                            {lang === 'bn' ? dest.nameBn : dest.name}
                                                        </span>
                                                        <span className="text-xs text-charcoal-400">{dest.category}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {searchResults.foods.length > 0 && (
                                        <div>
                                            <h4 className="eyebrow mb-2 text-charcoal-400">
                                                {lang === 'bn' ? 'খাবার ও পণ্য' : 'Food & Products'}
                                            </h4>
                                            <div className="space-y-1">
                                                {searchResults.foods.map((f) => (
                                                    <button
                                                        key={f.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setSearchOpen(false);
                                                            onNavigate('food');
                                                        }}
                                                        className="w-full px-3 py-2 text-left text-sm font-medium text-charcoal-800 transition-colors hover:bg-forest-50 cursor-pointer"
                                                    >
                                                        {lang === 'bn' ? f.nameBn : f.name}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
