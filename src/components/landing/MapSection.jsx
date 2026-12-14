import React, { useMemo, useState } from 'react';
import { SectionHeading, EditorialLink } from '../Editorial.jsx';
import { Reveal } from '../Reveal.jsx';
import { regionStories } from '../../data/landingContent.js';
import { BdDistrictMap } from './BdDistrictMap.jsx';

/**
 * Bangladesh geographical storytelling.
 *
 * The map is drawn from the real 64-district boundary set published by
 * geoBoundaries (Bangladesh Bureau of Statistics and OCHA ROAP, CC BY-IGO
 * 3.0). Every polygon is a genuine administrative boundary, so a district
 * can be highlighted, searched and opened rather than merely marked with a
 * dot on an outline.
 */

/* The three great rivers of the delta, as documented courses. */
const RIVERS = [
    {
        id: 'jamuna',
        name: 'Jamuna',
        nameBn: 'যমুনা',
        // The Brahmaputra coming down from the Himalaya through Kurigram and
        // Gaibandha, past Bogura, down to the Padma confluence near Bhuapur.
        points: [
            [25.72, 89.63], [25.56, 89.55], [25.42, 89.58], [25.28, 89.63],
            [25.12, 89.63], [24.97, 89.7], [24.83, 89.79], [24.68, 89.82],
            [24.53, 89.83], [24.4, 89.9], [24.28, 89.97], [24.16, 90.0],
            [24.05, 90.06], [23.96, 90.11],
        ],
        note: 'Joins the Padma near Bhuapur',
        noteBn: 'ভুয়াপুরের কাছে পদ্মার সাথে মেশে',
    },
    {
        id: 'padma',
        name: 'Padma',
        nameBn: 'পদ্মা',
        // From the Bhuapur confluence south-east past Tangail and Mymensingh,
        // through Dhaka, then south-west past Chandpur to the estuary.
        points: [
            [23.96, 90.11], [23.92, 90.25], [23.86, 90.36], [23.81, 90.41],
            [23.74, 90.46], [23.66, 90.53], [23.56, 90.57], [23.46, 90.58],
            [23.36, 90.62], [23.28, 90.65], [23.23, 90.67], [23.14, 90.65],
            [23.05, 90.62], [22.96, 90.57], [22.88, 90.51], [22.8, 90.44],
            [22.72, 90.36], [22.63, 90.29], [22.54, 90.23],
        ],
        note: 'Flows south to the Bay of Bengal',
        noteBn: 'দক্ষিণে গিয়ে বঙ্গোপসাগরে মিশে',
    },
    {
        id: 'meghna',
        name: 'Meghna',
        nameBn: 'মেঘনা',
        // Down from the hills of Sylhet past Brahmanbaria, meeting the Padma
        // at Chandpur, then splitting into the southern distributaries.
        points: [
            [24.88, 91.83], [24.78, 91.7], [24.66, 91.56], [24.55, 91.44],
            [24.45, 91.3], [24.33, 91.17], [24.22, 91.05], [24.11, 90.96],
            [24.0, 90.89], [23.89, 90.83], [23.77, 90.76], [23.64, 90.72],
            [23.5, 90.69], [23.36, 90.68], [23.23, 90.67], [23.1, 90.6],
            [22.97, 90.52], [22.85, 90.43], [22.7, 90.35],
        ],
        note: 'The eastern distributary',
        noteBn: 'পূর্বের প্রধান শাখা',
    },
];

export const MapSection = ({ lang, t, districts, onNavigate }) => {
    const [selectedId, setSelectedId] = useState(null);
    const [query, setQuery] = useState('');
    const isBn = lang === 'bn';

    const ordered = useMemo(
        () => [...(districts ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
        [districts],
    );

    /* Filter the district list by the search box. */
    const matches = useMemo(() => {
        const term = query.trim().toLowerCase();
        if (!term) return [];
        return ordered.filter((district) => {
            const haystack = [
                district.name,
                district.nameBn,
                district.mainAttraction,
                district.mainAttractionBn,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
            return haystack.includes(term);
        });
    }, [ordered, query]);

    const openDistrict = (district) => {
        if (!district) return;
        onNavigate('district', district.id);
    };

    return (
        <section id="regions" className="bg-cream-100 py-20 lg:py-28">
            <div className="editorial-shell">
                <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
                    {/* Editorial column */}
                    <div className="lg:col-span-6">
                        <Reveal>
                            <SectionHeading
                                eyebrow={t.mapEyebrow}
                                title={t.mapTitle}
                                intro={t.mapIntro}
                            />
                        </Reveal>

                        <Reveal delay={1}>
                            <div className="mt-10 border-l-2 border-gold-500 pl-6">
                                <h3 className="display-heading text-xl text-charcoal-900">
                                    {t.mapLegendTitle}
                                </h3>
                                <p className="mt-3 text-[0.925rem] leading-[1.85] text-charcoal-600">
                                    {t.mapLegendBody}
                                </p>
                            </div>
                        </Reveal>

                        <Reveal delay={2}>
                            <ul className="mt-10 space-y-5">
                                {regionStories.map((story) => (
                                    <li
                                        key={story.id}
                                        className="border-b border-charcoal-800/10 pb-4"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => onNavigate('explore')}
                                            className="group flex w-full cursor-pointer items-baseline justify-between gap-4 text-left"
                                        >
                                            <span className="text-[0.95rem] font-medium text-charcoal-900 transition-colors group-hover:text-forest-700">
                                                {isBn ? story.nameBn : story.name}
                                            </span>
                                            <span className="shrink-0 text-[0.75rem] text-charcoal-400">
                                                {isBn ? story.noteBn : story.note}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </Reveal>

                        <Reveal delay={3}>
                            <div className="mt-9">
                                <button
                                    type="button"
                                    onClick={() => onNavigate('explore')}
                                    className="btn-editorial btn-editorial--forest"
                                >
                                    {t.mapCta}
                                </button>
                            </div>
                        </Reveal>
                    </div>

                    {/* Map canvas */}
                    <div className="lg:col-span-6">
                        <Reveal delay={1}>
                            {/*
                                Bangladesh is taller than it is wide, so the
                                canvas is proportioned to the country rather
                                than to a square. The map fills the frame
                                instead of floating in a tall empty box.
                            */}
                            <div className="relative border border-charcoal-800/10 bg-cream-50">
                                {/*
                                    Bangladesh is taller than it is wide, so the
                                    canvas is proportioned to the country rather
                                    than to a square. The width is capped so the
                                    map reads as a portrait of the country
                                    instead of leaving wide empty margins.
                                */}
                                <div className="relative mx-auto h-[clamp(34rem,82vh,58rem)] w-full max-w-[33rem] overflow-hidden">
                                    <BdDistrictMap
                                        districts={ordered}
                                        lang={lang}
                                        t={t}
                                        selectedId={selectedId}
                                        onSelect={setSelectedId}
                                        onOpen={openDistrict}
                                    />
                                </div>

                                {/* District search */}
                                <div className="border-t border-charcoal-800/10 bg-cream-50 px-5 py-4 sm:px-6">
                                    <label
                                        htmlFor="bd-district-search"
                                        className="block text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-charcoal-500"
                                    >
                                        {t.mapSearchLabel}
                                    </label>
                                    <input
                                        id="bd-district-search"
                                        type="search"
                                        value={query}
                                        onChange={(event) => {
                                            setQuery(event.target.value);
                                            if (event.target.value.trim()) {
                                                setSelectedId(null);
                                            }
                                        }}
                                        placeholder={t.mapSearchPlaceholder}
                                        className="mt-2 w-full border border-charcoal-800/15 bg-white px-4 py-2.5 text-sm text-charcoal-900 outline-none transition-colors placeholder:text-charcoal-400 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
                                    />

                                    {matches.length > 0 && (
                                        <ul className="mt-3 max-h-56 overflow-y-auto border border-charcoal-800/10 bg-white">
                                            {matches.map((district) => (
                                                <li key={district.id}>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setQuery('');
                                                            setSelectedId(district.id);
                                                        }}
                                                        onMouseEnter={() =>
                                                            setSelectedId(district.id)
                                                        }
                                                        className="flex w-full items-baseline justify-between gap-3 border-b border-charcoal-800/5 px-4 py-2.5 text-left transition-colors last:border-b-0 hover:bg-cream-50"
                                                    >
                                                        <span className="text-sm font-medium text-charcoal-900">
                                                            {isBn
                                                                ? district.nameBn
                                                                : district.name}
                                                        </span>
                                                        <span className="truncate text-xs text-charcoal-500">
                                                            {isBn
                                                                ? district.mainAttractionBn
                                                                : district.mainAttraction}
                                                        </span>
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}

                                    {query.trim() && matches.length === 0 && (
                                        <p className="mt-3 text-xs text-charcoal-500">
                                            {t.mapNoResults}
                                        </p>
                                    )}

                                    <p className="mt-3 text-xs text-charcoal-400">
                                        {t.mapHoverHint}
                                    </p>
                                </div>
                            </div>
                        </Reveal>

                        {/* River key */}
                        <Reveal delay={2}>
                            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
                                {RIVERS.map((river) => (
                                    <div key={river.id} className="flex items-center gap-2.5">
                                        <span
                                            aria-hidden="true"
                                            className="h-px w-7 bg-forest-700"
                                        />
                                        <span className="text-xs text-charcoal-600">
                                            <span className="font-medium text-charcoal-900">
                                                {isBn ? river.nameBn : river.name}
                                            </span>
                                            <span className="text-charcoal-400">
                                                {' '}
                                                — {isBn ? river.noteBn : river.note}
                                            </span>
                                        </span>
                                    </div>
                                ))}
                                <div className="flex items-center gap-2.5">
                                    <span
                                        aria-hidden="true"
                                        className="h-2 w-2 rounded-full bg-forest-900"
                                    />
                                    <span className="text-xs text-charcoal-600">
                                        {t.mapDistrictCount}
                                    </span>
                                </div>
                            </div>
                        </Reveal>

                        <Reveal delay={3}>
                            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                                <EditorialLink onClick={() => onNavigate('maps')}>
                                    {t.footerExploreMap}
                                </EditorialLink>
                                <span className="text-xs text-charcoal-400">
                                    {t.mapSource}
                                </span>
                            </div>
                        </Reveal>
                    </div>
                </div>
            </div>
        </section>
    );
};
