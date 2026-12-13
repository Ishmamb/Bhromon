import React from 'react';
import { foodCollection } from '../../data/landingContent.js';
import { SectionHeading, EditorialLink } from '../Editorial.jsx';
import { Reveal } from '../Reveal.jsx';
import { SafeImage } from '../SafeImage.jsx';

/**
 * "Every Region Has a Flavour."
 *
 * A photographic food collection laid out as an editorial contact sheet —
 * deliberately not a grid of identical rounded cards.
 */
export const FoodSection = ({ lang, t, foods, onNavigate }) => {
    const isBn = lang === 'bn';

    // Prefer the live catalogue entries so the section reflects current data,
    // but fall back to the curated editorial collection.
    const items = foodCollection.map((entry) => {
        const match = foods?.find((food) => {
            const haystack = `${food.name} ${food.nameBn} ${food.districtName || ''}`.toLowerCase();
            const token = entry.name.toLowerCase().split(' ')[0];
            return haystack.includes(token);
        });
        return { ...entry, live: match || null };
    });

    return (
        <section id="food" className="bg-cream-50 py-20 lg:py-28">
            <div className="editorial-shell">
                <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
                    <Reveal>
                        <SectionHeading
                            eyebrow={t.foodEyebrow}
                            title={t.foodTitle}
                            intro={t.foodIntro}
                        />
                    </Reveal>
                    <Reveal delay={1}>
                        <EditorialLink onClick={() => onNavigate('food')}>
                            {t.foodCta}
                        </EditorialLink>
                    </Reveal>
                </div>

                {/* Lead dish */}
                {items[0] && (
                    <Reveal delay={1} className="mt-14">
                        <article className="group grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
                            <button
                                type="button"
                                onClick={() => onNavigate('food')}
                                className="relative block h-[260px] w-full overflow-hidden bg-cream-200 text-left sm:h-[340px] lg:col-span-7 lg:h-[420px]"
                            >
                                <SafeImage
                                    src={items[0].image}
                                    alt={isBn ? items[0].nameBn : items[0].name}
                                    className="frame-img frame-img--slow"
                                />
                                <span
                                    aria-hidden="true"
                                    className="absolute inset-0 bg-gradient-to-t from-forest-950/55 via-transparent to-transparent"
                                />
                            </button>
                            <div className="flex flex-col justify-center lg:col-span-5">
                                <p className="eyebrow text-gold-700">
                                    {isBn ? items[0].districtBn : items[0].district}
                                </p>
                                <h3 className="display-heading heading-feature mt-3 text-charcoal-900">
                                    {isBn ? items[0].nameBn : items[0].name}
                                </h3>
                                <p className="mt-5 max-w-lg text-[0.95rem] leading-[1.9] text-charcoal-600">
                                    {isBn ? items[0].descriptionBn : items[0].description}
                                </p>
                                <div className="mt-7">
                                    <EditorialLink onClick={() => onNavigate('food')}>
                                        {t.foodCta}
                                    </EditorialLink>
                                </div>
                            </div>
                        </article>
                    </Reveal>
                )}

                {/* Remaining dishes */}
                <div className="mt-16 grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3 lg:gap-x-10 lg:gap-y-16">
                    {items.slice(1).map((item, index) => (
                        <Reveal key={item.id} delay={(index % 3) + 1} className="group">
                            <article>
                                <button
                                    type="button"
                                    onClick={() => onNavigate('food')}
                                    className="relative block aspect-[4/5] w-full overflow-hidden bg-cream-200 text-left"
                                >
                                    <SafeImage
                                        src={item.image}
                                        alt={isBn ? item.nameBn : item.name}
                                        className="frame-img frame-img--slow"
                                    />
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-0 bg-gradient-to-t from-forest-950/65 via-transparent to-transparent opacity-85 transition-opacity duration-500 group-hover:opacity-100"
                                    />
                                    <span className="absolute bottom-3 left-3 right-3">
                                        <span className="eyebrow block text-gold-300">
                                            {isBn ? item.districtBn : item.district}
                                        </span>
                                        <span className="display-heading mt-1 block text-lg text-cream-100">
                                            {isBn ? item.nameBn : item.name}
                                        </span>
                                    </span>
                                </button>
                                <p className="mt-3.5 text-[0.85rem] leading-[1.75] text-charcoal-600">
                                    {isBn ? item.descriptionBn : item.description}
                                </p>
                            </article>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
};
