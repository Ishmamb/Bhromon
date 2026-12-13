import React from 'react';
import { translations } from '../i18n/translations.js';
import { Hero } from '../components/landing/Hero.jsx';
import { DestinationsSection } from '../components/landing/DestinationsSection.jsx';
import { SeasonsSection } from '../components/landing/SeasonsSection.jsx';
import { MapSection } from '../components/landing/MapSection.jsx';
import { ExperiencesSection } from '../components/landing/ExperiencesSection.jsx';
import { FoodSection } from '../components/landing/FoodSection.jsx';
import { JourneysSection } from '../components/landing/JourneysSection.jsx';
import { GallerySection } from '../components/landing/GallerySection.jsx';
import { GhurAiAssistant } from '../components/landing/GhurAiAssistant.jsx';

/**
 * The Bhromon landing page.
 *
 * Assembled from the editorial section components so each part stays
 * independently maintainable. The hero is full-bleed and sits behind the
 * transparent masthead, so the page opens with no top padding.
 */
export const HomePage = ({ lang, destinations, districts, foods, onNavigate, onQuickSearch }) => {
    const t = translations[lang];

    return (
        <div className="pb-14 lg:pb-0">
            <Hero
                lang={lang}
                t={t}
                onNavigate={onNavigate}
                onQuickSearch={onQuickSearch}
            />

            <DestinationsSection
                lang={lang}
                t={t}
                destinations={destinations}
                onNavigate={onNavigate}
            />

            <SeasonsSection lang={lang} t={t} onNavigate={onNavigate} />

            <MapSection
                lang={lang}
                t={t}
                districts={districts}
                onNavigate={onNavigate}
            />

            <ExperiencesSection lang={lang} t={t} onNavigate={onNavigate} />

            <FoodSection
                lang={lang}
                t={t}
                foods={foods}
                onNavigate={onNavigate}
            />

            <JourneysSection lang={lang} t={t} onNavigate={onNavigate} />

            <GallerySection lang={lang} t={t} />

            <GhurAiAssistant lang={lang} t={t} />
        </div>
    );
};
