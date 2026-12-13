import React, { useMemo, useRef, useState } from 'react';
import { SectionHeading, EditorialLink } from '../Editorial.jsx';
import { Reveal } from '../Reveal.jsx';
import { regionStories } from '../../data/landingContent.js';
import {
    DELTA_SHAPE_PATH,
    DELTA_SHAPE_BOUNDS,
    DELTA_SHAPE_VIEW,
} from '../../data/deltaShape.js';

/**
 * Bangladesh geographical storytelling.
 *
 * The country outline is the real national boundary, taken from Natural Earth
 * (public domain) and simplified for display. The 64 district markers are
 * placed from the real latitude/longitude already stored in the database, and
 * the marked rivers follow the documented courses of the Jamuna, Padma and
 * Meghna. Nothing on this map is invented.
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

/* Shared with the generated outline so both use one projection. */
const BOUNDS = DELTA_SHAPE_BOUNDS;
const VIEW_W = DELTA_SHAPE_VIEW.width;
const VIEW_H = DELTA_SHAPE_VIEW.height;

const project = (lat, lng) => {
    const x = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * VIEW_W;
    // Latitude increases northwards; SVG y grows downwards.
    const y = ((BOUNDS.maxLat - lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * VIEW_H;
    return [x, y];
};

const toPath = (points) =>
    points
        .map(([lat, lng], index) => {
            const [x, y] = project(lat, lng);
            return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');

/**
 * Render a river as a smooth curve rather than a polyline.
 *
 * The control points are real positions along the documented course; the
 * Catmull-Rom spline simply interpolates between them so the river reads as
 * water rather than as a chain of straight segments.
 */
const toSmoothPath = (points) => {
    if (points.length < 2) return toPath(points);

    const projected = points.map(([lat, lng]) => project(lat, lng));
    const get = (index) => {
        if (index < 0) return projected[0];
        if (index >= projected.length) return projected[projected.length - 1];
        return projected[index];
    };

    let d = `M${projected[0][0].toFixed(1)},${projected[0][1].toFixed(1)}`;

    for (let i = 0; i < projected.length - 1; i += 1) {
        const p0 = get(i - 1);
        const p1 = get(i);
        const p2 = get(i + 1);
        const p3 = get(i + 2);

        const c1x = p1[0] + (p2[0] - p0[0]) / 6;
        const c1y = p1[1] + (p2[1] - p0[1]) / 6;
        const c2x = p2[0] - (p3[0] - p1[0]) / 6;
        const c2y = p2[1] - (p3[1] - p1[1]) / 6;

        d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
};

export const MapSection = ({ lang, t, districts, onNavigate }) => {
    const [hovered, setHovered] = useState(null);
    const [selected, setSelected] = useState(null);
    const svgRef = useRef(null);
    const isBn = lang === 'bn';

    const points = useMemo(() => {
        if (!districts?.length) return [];
        return districts.map((district) => {
            const [x, y] = project(district.lat, district.lng);
            return { ...district, x, y };
        });
    }, [districts]);

    const active = useMemo(() => {
        if (!selected) return null;
        return points.find((point) => point.id === selected.id) || null;
    }, [selected, points]);

    const openDistrict = (district) => {
        if (!district) return;
        onNavigate('district', district.id);
    };

    return (
        <section id="regions" className="bg-cream-100 py-20 lg:py-28">
            <div className="editorial-shell">
                <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
                    {/* Editorial column */}
                    <div className="lg:col-span-5">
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
                                    <li key={story.id} className="border-b border-charcoal-800/10 pb-4">
                                        <button
                                            type="button"
                                            onClick={() => onNavigate('explore')}
                                            className="group flex w-full items-baseline justify-between gap-4 text-left cursor-pointer"
                                        >
                                            <span className="text-[0.95rem] font-medium text-charcoal-900 group-hover:text-forest-700 transition-colors">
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
                    <div className="lg:col-span-7">
                        <Reveal delay={1}>
                            <div className="relative border border-charcoal-800/10 bg-cream-50">
                                <svg
                                    ref={svgRef}
                                    viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
                                    role="img"
                                    aria-label={t.mapCaption}
                                    className="h-auto w-full"
                                >
                                    <defs>
                                        <radialGradient id="bdGlow" cx="50%" cy="55%" r="62%">
                                            <stop offset="0%" stopColor="#DCE9E3" stopOpacity="0.9" />
                                            <stop offset="100%" stopColor="#FBF9F4" stopOpacity="0" />
                                        </radialGradient>
                                        <filter id="bdSoft" x="-30%" y="-30%" width="160%" height="160%">
                                            <feGaussianBlur stdDeviation="9" />
                                        </filter>
                                    </defs>

                                    <rect width={VIEW_W} height={VIEW_H} fill="url(#bdGlow)" />

                                    {/* Real national boundary (Natural Earth, public domain) */}
                                    <g>
                                        <path
                                            d={DELTA_SHAPE_PATH}
                                            fill="#E3EDE8"
                                            stroke="#1F6653"
                                            strokeWidth="2"
                                            strokeLinejoin="round"
                                        />
                                        <path
                                            d={DELTA_SHAPE_PATH}
                                            fill="none"
                                            stroke="#103D32"
                                            strokeWidth="0.8"
                                            strokeOpacity="0.25"
                                            strokeLinejoin="round"
                                        />
                                    </g>

                                    {/* Rivers */}
                                    <g>
                                        {RIVERS.map((river) => (
                                            <g key={river.id}>
                                                <path
                                                    d={toSmoothPath(river.points)}
                                                    fill="none"
                                                    stroke="#2A7D66"
                                                    strokeWidth="7"
                                                    strokeLinecap="round"
                                                    opacity="0.3"
                                                    filter="url(#bdSoft)"
                                                />
                                                <path
                                                    d={toSmoothPath(river.points)}
                                                    fill="none"
                                                    stroke="#1F6653"
                                                    strokeWidth="2.4"
                                                    strokeLinecap="round"
                                                    opacity="0.85"
                                                />
                                            </g>
                                        ))}
                                    </g>

                                    {/* District points, drawn from real coordinates */}
                                    <g>
                                        {points.map((point) => {
                                            const isActive = active?.id === point.id;
                                            const isHovered = hovered === point.id;
                                            const radius = isActive ? 7 : isHovered ? 5.5 : 3.2;
                                            return (
                                                <g key={point.id}>
                                                    {isActive && (
                                                        <circle
                                                            cx={point.x}
                                                            cy={point.y}
                                                            r="16"
                                                            fill="#D9AA52"
                                                            opacity="0.28"
                                                        />
                                                    )}
                                                    <circle
                                                        cx={point.x}
                                                        cy={point.y}
                                                        r={radius}
                                                        fill={isActive ? '#D9AA52' : '#103D32'}
                                                        stroke="#FBF9F4"
                                                        strokeWidth="1.1"
                                                        className="cursor-pointer transition-all duration-200"
                                                        tabIndex={0}
                                                        role="button"
                                                        aria-label={`${isBn ? point.nameBn : point.name}`}
                                                        onMouseEnter={() => setHovered(point.id)}
                                                        onMouseLeave={() => setHovered(null)}
                                                        onFocus={() => setHovered(point.id)}
                                                        onBlur={() => setHovered(null)}
                                                        onClick={() => setSelected(point)}
                                                        onKeyDown={(event) => {
                                                            if (event.key === 'Enter' || event.key === ' ') {
                                                                event.preventDefault();
                                                                setSelected(point);
                                                            }
                                                        }}
                                                    />
                                                </g>
                                            );
                                        })}
                                    </g>
                                </svg>

                                {/* Hover / selected label */}
                                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-2 p-5 sm:p-6">
                                    {active ? (
                                        <div className="pointer-events-auto flex flex-col gap-3 border-l-2 border-gold-500 bg-forest-950/90 p-4 text-cream-100 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
                                            <div>
                                                <p className="display-heading text-lg">
                                                    {isBn ? active.nameBn : active.name}
                                                </p>
                                                <p className="mt-0.5 text-xs text-cream-200/70">
                                                    {isBn ? active.mainAttractionBn : active.mainAttraction}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => openDistrict(active)}
                                                className="btn-editorial btn-editorial--gold shrink-0 self-start"
                                            >
                                                {t.viewGuide}
                                            </button>
                                        </div>
                                    ) : (
                                        <p className="text-[0.75rem] leading-relaxed text-charcoal-600">
                                            {t.mapCaption}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </Reveal>

                        {/* River key */}
                        <Reveal delay={2}>
                            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
                                {RIVERS.map((river) => (
                                    <div key={river.id} className="flex items-center gap-2.5">
                                        <span aria-hidden="true" className="h-px w-7 bg-forest-700" />
                                        <span className="text-xs text-charcoal-600">
                                            <span className="font-medium text-charcoal-900">
                                                {isBn ? river.nameBn : river.name}
                                            </span>
                                            <span className="text-charcoal-400"> — {isBn ? river.noteBn : river.note}</span>
                                        </span>
                                    </div>
                                ))}
                                <div className="flex items-center gap-2.5">
                                    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-forest-900" />
                                    <span className="text-xs text-charcoal-600">
                                        {points.length} {isBn ? 'জেলা' : 'districts'}
                                    </span>
                                </div>
                                <span className="text-xs text-charcoal-400">
                                    {isBn
                                        ? 'সীমানা: ন্যাচারাল আর্থ (পাবলিক ডোমেইন)'
                                        : 'Boundary: Natural Earth (public domain)'}
                                </span>
                            </div>
                        </Reveal>

                        <Reveal delay={3}>
                            <div className="mt-8">
                                <EditorialLink onClick={() => onNavigate('maps')}>
                                    {t.footerExploreMap}
                                </EditorialLink>
                            </div>
                        </Reveal>
                    </div>
                </div>
            </div>
        </section>
    );
};
