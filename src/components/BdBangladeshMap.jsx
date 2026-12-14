import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { pointInsideDistrict } from '../utils/bdGeometry.js';

/**
 * The Bangladesh locator map used across district and place pages.
 *
 * The country outline is always the whole of Bangladesh, drawn from the same
 * real 64-district boundary set the landing map uses (geoBoundaries gbOpen
 * BGD ADM2, BBS / OCHA ROAP, CC BY-IGO 3.0). The camera is locked to the
 * country, so every district and every place sits in the same frame and the
 * reader can always see where it is in the delta.
 *
 * The active district is lifted out of the background: the rest of the
 * country recedes to a pale green wash, the active district keeps its true
 * fill and takes a red ring, and the places inside it get a marker that
 * pulses. Markers for food, culture and the other catalogue kinds are drawn
 * as small coloured dots so a reader can see at a glance what the district is
 * known for.
 */

/* The palette the map is drawn in. */
const COLORS = {
    /* The country outline, drawn over every fill. */
    coast: '#0B3A2E',
    /* The active district's own fill. */
    active: '#7FC0A0',
    /* The active district's ring. */
    activeRing: '#F42A41',
    /* The wash the rest of the country recedes to. */
    muted: '#DCEAE1',
    /* The hairline between two districts. */
    border: '#7FA492',
    /* The water and the empty area around the country. */
    water: '#7FB5A6',
};

/* The marker colours, one per catalogue kind. */
const MARKER_COLORS = {
    Historical: '#F42A41',
    Nature: '#2E7D32',
    'Famous Food': '#E07A1F',
    'Traditional Products': '#8B5CF6',
    Cultural: '#C026D3',
    Adventure: '#0EA5E9',
    Religious: '#B45309',
    default: '#F42A41',
};

function markerColor(kind) {
    if (!kind) return MARKER_COLORS.default;
    return MARKER_COLORS[kind] ?? MARKER_COLORS.default;
}

/**
 * Build the Leaflet panes so the country outline sits above the district
 * fills but below the labels and the markers.
 */
function ensurePanes(map) {
    map.createPane('bd-loc-land');
    map.getPane('bd-loc-land').style.zIndex = 250;

    map.createPane('bd-loc-border');
    map.getPane('bd-loc-border').style.zIndex = 420;

    map.createPane('bd-loc-label');
    map.getPane('bd-loc-label').style.zIndex = 460;

    map.createPane('bd-loc-focus');
    map.getPane('bd-loc-focus').style.zIndex = 440;
}

/**
 * The label anchor for a district. The boundary file carries a centroid for
 * each district, but for the very small ones around Dhaka that centroid
 * falls outside the visible shape, so a label is only drawn where the
 * district is big enough to hold it.
 */
function labelFor(feature) {
    const [lng, lat] = feature.properties.label;
    return [lat, lng];
}

export const BdBangladeshMap = ({
    districtId,
    destinations = [],
    foods = [],
    lang = 'en',
    showLabels = true,
    showMarkers = true,
    onSelectPlace,
    className = '',
    /*
     * The frame is given the same shape as the country, so the map fills
     * whatever width it is given instead of floating in empty water.
     * Bangladesh is roughly 1.26 times as tall as it is wide.
     */
    aspectRatio = '5 / 4',
}) => {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const districtLayersRef = useRef(new Map());
    const labelSvgRef = useRef(null);
    const labelNodesRef = useRef([]);
    const labelCleanupRef = useRef(null);
    const resizeCleanupRef = useRef(null);
    const countryBoundsRef = useRef(null);
    const [ready, setReady] = useState(false);
    /* Set once the districts have actually been drawn onto the map. */
    const [layersReady, setLayersReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [activePlace, setActivePlace] = useState(null);
    /* The active district's boundary, used to place the catalogue markers. */
    const [activeFeature, setActiveFeature] = useState(null);
    /* The active district's own record, for the name in the legend. */
    const [activeDistrict, setActiveDistrict] = useState(null);
    const isBn = lang === 'bn';

    /*
     * The places that get a marker: the destinations inside the district and
     * the food and products it is known for. Both are keyed so that a place
     * is only marked once.
     *
     * The destinations carry a real coordinate. The food and product records
     * do not, so each one is placed at a point inside the district's own
     * boundary instead of being left off the map.
     */
    const places = useMemo(() => {
        const list = [];
        const seen = new Set();

        for (const dest of destinations) {
            if (!dest.lat || !dest.lng) continue;
            const key = `dest:${dest.id}`;
            if (seen.has(key)) continue;
            seen.add(key);
            list.push({
                key,
                id: dest.id,
                lat: dest.lat,
                lng: dest.lng,
                name: isBn ? dest.nameBn || dest.name : dest.name,
                kind: dest.category,
                imageUrl: dest.imageUrl,
                kindLabel: 'Place',
            });
        }

        for (const food of foods) {
            const key = `food:${food.id}`;
            if (seen.has(key)) continue;

            let lat = food.lat;
            let lng = food.lng;

            if (!lat || !lng) {
                const inside = activeFeature
                    ? pointInsideDistrict(activeFeature, food.id)
                    : null;
                if (!inside) continue;
                [lat, lng] = inside;
            }

            seen.add(key);
            list.push({
                key,
                id: food.id,
                lat,
                lng,
                name: isBn ? food.nameBn || food.name : food.name,
                kind: food.type,
                imageUrl: food.imageUrl,
                kindLabel: food.type === 'Famous Food' ? 'Food' : 'Product',
            });
        }

        return list;
    }, [destinations, foods, isBn, activeFeature]);

    /* Create the map once, and tear it down when the component unmounts. */
    useEffect(() => {
        if (!containerRef.current || mapRef.current) return undefined;

        const map = L.map(containerRef.current, {
            center: [23.685, 90.3563],
            zoom: 7,
            minZoom: 5,
            maxZoom: 11,
            /*
             * The camera is set to a fractional zoom so the country can be
             * framed exactly against the shape of its frame. With snapping
             * on, Leaflet rounds the zoom down to a whole number and the
             * country ends up floating in empty water.
             */
            zoomSnap: 0.05,
            zoomControl: false,
            attributionControl: false,
            scrollWheelZoom: false,
            dragging: true,
            tap: false,
            keyboard: true,
        });

        ensurePanes(map);

        /*
         * The attribution sits at the top of the map, because the bottom
         * of the frame belongs to the legend.
         */
        L.control.attribution({ position: 'topleft', prefix: false })
            .addAttribution('Boundaries: geoBoundaries / BBS / OCHA ROAP (CC BY-IGO 3.0)')
            .addTo(map);

        mapRef.current = map;
        setReady(true);

        return () => {
            map.remove();
            mapRef.current = null;
            districtLayersRef.current.clear();
            labelNodesRef.current = [];
            labelSvgRef.current = null;
            labelCleanupRef.current = null;
            resizeCleanupRef.current = null;
        };
    }, []);

    /* Load the boundary data and draw the country. */
    useEffect(() => {
        if (!ready) return undefined;
        let cancelled = false;

        async function load() {
            try {
                const { BD_DISTRICTS, BD_BOUNDS } = await import('../data/bdDistricts.js');
                if (cancelled) return;

                const map = mapRef.current;
                if (!map) return;

                const labelNodes = [];
                labelNodesRef.current = [];

                const group = L.geoJSON(BD_DISTRICTS, {
                    pane: 'bd-loc-land',
                    style: () => ({
                        fillColor: COLORS.muted,
                        fillOpacity: 1,
                        color: COLORS.border,
                        weight: 0.7,
                        opacity: 0.65,
                    }),
                    onEachFeature(feature, layer) {
                        districtLayersRef.current.set(feature.properties.id, layer);

                        const name = isBn
                            ? feature.properties.nameBn
                            : feature.properties.name;

                        if (name) {
                            layer.bindTooltip(
                                `<span class="bd-tip-name">${name}</span>`,
                                {
                                    direction: 'top',
                                    offset: [0, -6],
                                    sticky: true,
                                    className: 'bd-tooltip',
                                },
                            );
                        }

                        layer.on({
                            mouseover: () => {
                                if (feature.properties.id === districtId) return;
                                layer.setStyle({
                                    fillColor: '#BCDCCB',
                                    fillOpacity: 1,
                                    weight: 1.3,
                                    opacity: 0.9,
                                });
                                layer.bringToFront();
                            },
                            mouseout: () => {
                                if (feature.properties.id === districtId) return;
                                layer.setStyle({
                                    fillColor: COLORS.muted,
                                    fillOpacity: 1,
                                    color: COLORS.border,
                                    weight: 0.7,
                                    opacity: 0.65,
                                });
                            },
                        });
                    },
                });

                group.addTo(map);

                /*
                 * The districts are on the map now, so the effects that
                 * style and highlight them can run.
                 */
                setLayersReady(true);

                /*
                 * The national outline, drawn on top of the district fills.
                 *
                 * It is drawn on a canvas renderer rather than the default
                 * SVG one. Every district ring is stroked into the same
                 * canvas, so the shared edges of two neighbouring districts
                 * are painted over one another and the country reads as a
                 * single silhouette with a clean outer edge, instead of as
                 * sixty-four overlapping heavy borders.
                 */
                const outlineCanvas = L.canvas({
                    pane: 'bd-loc-border',
                    padding: 0.5,
                });

                /*
                 * A wide, faint stroke under the outline. It sits on the
                 * water around the country and breathes slowly, so the
                 * delta reads as a living coastline rather than a flat
                 * shape cut out of a background.
                 */
                L.geoJSON(BD_DISTRICTS, {
                    pane: 'bd-loc-border',
                    interactive: false,
                    renderer: outlineCanvas,
                    style: () => ({
                        fill: false,
                        color: '#EAF5EF',
                        weight: 7,
                        opacity: 0.5,
                        lineJoin: 'round',
                        className: 'bd-loc-halo',
                    }),
                }).addTo(map);

                L.geoJSON(BD_DISTRICTS, {
                    pane: 'bd-loc-border',
                    interactive: false,
                    renderer: outlineCanvas,
                    style: () => ({
                        fill: false,
                        color: COLORS.coast,
                        weight: 1.6,
                        opacity: 0.85,
                        lineJoin: 'round',
                    }),
                }).addTo(map);

                /*
                 * District labels are drawn into their own SVG overlay that
                 * sits in the label pane, so they share one coordinate space
                 * with the district shapes and stay locked to them when the
                 * map pans or zooms.
                 *
                 * The overlay is positioned by hand rather than through a
                 * Leaflet renderer, because a renderer computes its own
                 * origin from the map's pixel origin and the labels then
                 * drift away from the shapes they belong to.
                 */
                const labelSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                labelSvg.setAttribute('class', 'bd-loc-label-svg');
                const labelGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                labelSvg.appendChild(labelGroup);

                /*
                 * The 64 districts cannot all carry a visible name at once.
                 * The biggest districts are placed first, and a name is only
                 * drawn where it does not collide with one already placed.
                 */
                const ordered = [...BD_DISTRICTS.features].sort(
                    (a, b) => (b.properties.area ?? 0) - (a.properties.area ?? 0),
                );

                const placed = [];
                const LABEL_HEIGHT = 11;
                const LABEL_PADDING = 2;

                for (const feature of ordered) {
                    const name = isBn
                        ? feature.properties.nameBn
                        : feature.properties.name;
                    if (!name) continue;

                    const [lat, lng] = labelFor(feature);
                    const point = map.latLngToContainerPoint([lat, lng]);
                    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');

                    text.setAttribute('class', 'bd-loc-label');
                    text.setAttribute('x', String(point.x));
                    text.setAttribute('y', String(point.y));
                    text.setAttribute('text-anchor', 'middle');
                    text.setAttribute('dominant-baseline', 'central');
                    text.textContent = name;

                    const halfWidth = name.length * 2.9 + LABEL_PADDING;
                    const box = {
                        left: point.x - halfWidth,
                        right: point.x + halfWidth,
                        top: point.y - LABEL_HEIGHT / 2 - LABEL_PADDING,
                        bottom: point.y + LABEL_HEIGHT / 2 + LABEL_PADDING,
                    };

                    /*
                     * A name is only drawn where it fits inside the
                     * district it belongs to. Around Dhaka the districts are
                     * narrower than their names, and a name that spills
                     * into its neighbour is worse than no name at all —
                     * the district still answers to its tooltip.
                     */
                    const bbox = feature.properties.bbox;
                    const nw = map.latLngToContainerPoint([bbox[3], bbox[0]]);
                    const se = map.latLngToContainerPoint([bbox[1], bbox[2]]);
                    const fits =
                        box.left >= nw.x &&
                        box.right <= se.x &&
                        box.top >= nw.y &&
                        box.bottom <= se.y;

                    const collides = placed.some(
                        (other) =>
                            box.left < other.right &&
                            box.right > other.left &&
                            box.top < other.bottom &&
                            box.bottom > other.top,
                    );

                    if (collides || !fits) {
                        text.setAttribute('class', 'bd-loc-label bd-loc-label--hidden');
                        text.dataset.crowded = 'yes';
                    } else {
                        placed.push(box);
                    }

                    labelGroup.appendChild(text);
                    labelNodes.push({ text, lat, lng, feature });
                }
                labelNodesRef.current = labelNodes;

                /*
                 * The active district's boundary is kept so the catalogue
                 * markers can be placed inside it.
                 */
                const active = BD_DISTRICTS.features.find(
                    (feature) => feature.properties.id === districtId,
                );
                setActiveFeature(active ?? null);
                setActiveDistrict(
                    active
                        ? {
                              id: active.properties.id,
                              name: active.properties.name,
                              nameBn: active.properties.nameBn,
                          }
                        : null,
                );

                const labelPane = map.getPane('bd-loc-label');
                if (labelPane) {
                    labelPane.appendChild(labelSvg);
                    labelSvgRef.current = labelSvg;
                }

                /* Keep the overlay in step with the map. */
                const syncLabels = () => {
                    const size = map.getSize();
                    labelSvg.setAttribute('width', String(size.x));
                    labelSvg.setAttribute('height', String(size.y));
                    labelSvg.setAttribute('viewBox', `0 0 ${size.x} ${size.y}`);

                    for (const node of labelNodes) {
                        const point = map.latLngToContainerPoint([node.lat, node.lng]);
                        node.text.setAttribute('x', String(point.x));
                        node.text.setAttribute('y', String(point.y));
                    }
                };
                syncLabels();
                map.on('move zoom resize', syncLabels);
                labelCleanupRef.current = () => {
                    map.off('move zoom resize', syncLabels);
                };

                /*
                 * Frame the country. The bounds are fitted on the outline
                 * itself rather than on the raw coordinate rectangle, so
                 * the map is not pushed sideways by the far-western tip of
                 * Panchagarh.
                 */
                const countryBounds = L.latLngBounds([]);
                for (const layer of districtLayersRef.current.values()) {
                    countryBounds.extend(layer.getBounds());
                }
                const bounds = countryBounds.isValid()
                    ? countryBounds
                    : L.latLngBounds(
                          [BD_BOUNDS.minLat, BD_BOUNDS.minLng],
                          [BD_BOUNDS.maxLat, BD_BOUNDS.maxLng],
                      );
                countryBoundsRef.current = bounds;

                /*
                 * Frame the country.
                 *
                 * The frame is given the same shape as the country, so
                 * one zoom fills the frame in both directions and the
                 * country does not float in a band of empty water.
                 *
                 * Leaflet's own fit is used to work out the zoom, because
                 * it accounts for the projection, which stretches with
                 * latitude — a country at 24°N needs a different zoom to a
                 * country on the equator for the same span of degrees.
                 *
                 * A little padding is left around the country, so the
                 * outermost districts — the tip of Cox's Bazar, the
                 * western edge of Panchagarh — are not drawn hard against
                 * the edge of the frame.
                 */
                const frameCountry = () => {
                    const size = map.getSize();
                    if (!size.x || !size.y) return;

                    const fitZoom = map.getBoundsZoom(bounds, false, [10, 10]);
                    const zoom = Math.min(
                        Math.max(fitZoom, map.getMinZoom()),
                        map.getMaxZoom(),
                    );

                    map.setView(bounds.getCenter(), zoom, { animate: false });
                };

                frameCountry();
                map.on('resize', frameCountry);

                /*
                 * Leaflet caches the container's size when the map is made,
                 * and the container here settles late: the page's fonts load
                 * after the map does and the column reflows underneath it.
                 * A marker placed against the stale size lands outside the
                 * map. Watching the container keeps the camera and every
                 * marker honest about where the map actually is.
                 */
                const observer = new ResizeObserver(() => {
                    if (cancelled) return;
                    map.invalidateSize({ animate: false });
                    frameCountry();
                    syncLabels();
                });
                observer.observe(containerRef.current);

                resizeCleanupRef.current = () => observer.disconnect();

                syncLabels();

                /* Leaflet needs a nudge when its container changes size. */
                setTimeout(() => {
                    if (cancelled) return;
                    map.invalidateSize();
                    frameCountry();
                    syncLabels();
                }, 120);
            } catch (error) {
                if (!cancelled) setFailed(true);
            }
        }

        load();
        return () => {
            cancelled = true;
            resizeCleanupRef.current?.();
            resizeCleanupRef.current = null;
            labelCleanupRef.current?.();
            labelCleanupRef.current = null;
            labelSvgRef.current?.remove();
            labelSvgRef.current = null;
        };
    }, [ready, isBn, districtId]);

    /*
     * Lift the active district out of the background. The rest of the
     * country recedes to a pale wash, the active district keeps its true
     * fill, and a red ring is drawn around it.
     *
     * This runs on `layersReady` rather than on `ready`, because the
     * districts are drawn inside the load effect and the layers map is
     * still empty when the map itself becomes ready.
     */
    useEffect(() => {
        for (const [id, layer] of districtLayersRef.current) {
            const isActive = id === districtId;
            layer.setStyle({
                fillColor: isActive ? COLORS.active : COLORS.muted,
                fillOpacity: 1,
                color: isActive ? COLORS.coast : COLORS.border,
                weight: isActive ? 1.8 : 0.7,
                opacity: isActive ? 1 : 0.65,
            });

            const element = layer.getElement?.();
            if (element) {
                element.classList.toggle('bd-loc-district--active', isActive);
            }

            if (isActive) {
                layer.bringToFront();
                const node = labelNodesRef.current.find(
                    (entry) => entry.feature.properties.id === id,
                );
                node?.text.classList.remove('bd-loc-label--hidden');
            }
        }
    }, [districtId, layersReady]);

    /*
     * The red ring around the active district. It is drawn as its own
     * layer so it can sit above every district fill without the fills
     * having to be redrawn.
     */
    const ringRef = useRef(null);
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !layersReady) return undefined;

        ringRef.current?.remove();
        ringRef.current = null;

        const layer = districtLayersRef.current.get(districtId);
        if (!layer) return undefined;

        const ring = L.geoJSON(layer.feature, {
            pane: 'bd-loc-focus',
            interactive: false,
            style: () => ({
                fill: false,
                color: COLORS.activeRing,
                weight: 2.6,
                opacity: 1,
                lineJoin: 'round',
                className: 'bd-loc-ring',
            }),
        });

        ring.addTo(map);
        ringRef.current = ring;

        return () => {
            ring.remove();
            ringRef.current = null;
        };
    }, [districtId, layersReady]);

    /*
     * The markers for the places inside the active district. Each one is a
     * coloured dot with a slow ripple, so the district's food and its
     * places read as a cluster of living detail rather than pins.
     */
    const markerLayerRef = useRef(null);
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !layersReady || !showMarkers) return undefined;

        markerLayerRef.current?.remove();
        markerLayerRef.current = null;

        const layer = L.layerGroup();
        const items = [];

        for (const place of places) {
            const color = markerColor(place.kind);
            const marker = L.marker([place.lat, place.lng], {
                pane: 'bd-loc-focus',
                icon: L.divIcon({
                    className: 'bd-loc-marker',
                    html: `<span class="bd-loc-marker__dot" style="--marker-color:${color}"></span><span class="bd-loc-marker__ripple" style="--marker-color:${color}"></span>`,
                    iconSize: [18, 18],
                    iconAnchor: [9, 9],
                }),
                keyboard: false,
                title: place.name,
            });

            /*
             * The popup opens to the side of the marker, so it does not
             * cover the district it is pointing at.
             */
            marker.bindPopup(
                `<div class="bd-loc-pop">
                    ${place.imageUrl ? `<img class="bd-loc-pop__img" src="${place.imageUrl}" alt="" />` : ''}
                    <div class="bd-loc-pop__body">
                        <span class="bd-loc-pop__kind" style="--marker-color:${color}">${place.kindLabel}</span>
                        <strong class="bd-loc-pop__name">${place.name}</strong>
                        <span class="bd-loc-pop__place">${place.kind}</span>
                    </div>
                </div>`,
                {
                    className: 'bd-loc-popup',
                    closeButton: false,
                    offset: [12, -10],
                    autoPanPadding: [24, 24],
                },
            );

            marker.on('click', () => {
                setActivePlace(place);
                onSelectPlace?.(place);
            });

            marker.addTo(layer);
            items.push(marker);
        }

        layer.addTo(map);
        markerLayerRef.current = layer;

        return () => {
            layer.remove();
            markerLayerRef.current = null;
        };
    }, [places, layersReady, showMarkers, onSelectPlace]);

    /* Keep the language of the labels in step with the toggle. */
    useEffect(() => {
        for (const node of labelNodesRef.current) {
            const name = isBn
                ? node.feature.properties.nameBn
                : node.feature.properties.name;
            if (name) node.text.textContent = name;
        }
    }, [isBn]);

    /* Hide the labels entirely when the map is small enough that they crowd. */
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !ready) return undefined;
        const apply = () => {
            const small = map.getSize().x < 420;
            for (const node of labelNodesRef.current) {
                if (!node.text.dataset.crowded) continue;
                node.text.classList.toggle('bd-loc-label--hidden', small);
            }
        };
        apply();
        map.on('resize', apply);
        return () => {
            map.off('resize', apply);
        };
    }, [ready]);

    return (
        <div className={`w-full ${className}`}>
            <div className="relative w-full overflow-hidden" style={aspectRatio ? { aspectRatio } : undefined}>
                <div
                    ref={containerRef}
                    data-testid="bd-bangladesh-map"
                    className="bd-loc-map h-full w-full bg-[#7FB5A6] outline-none"
                    role="application"
                    aria-label={
                        isBn
                            ? 'বাংলাদেশের মানচিত্র'
                            : 'Map of Bangladesh with the selected district highlighted'
                    }
                />

                {failed && (
                    <div className="absolute inset-0 flex items-center justify-center bg-cream-50/90 p-6 text-center">
                        <p className="text-sm text-charcoal-600">
                            {isBn ? 'মানচিত্রটি লোড করা যায়নি।' : 'The map could not be loaded.'}
                        </p>
                    </div>
                )}

                {/*
                    The active place, shown as a card when a marker is picked.
                    It sits above the map so the two never overlap.
                */}
                {activePlace && (
                    <div className="absolute inset-x-0 bottom-0 z-[1100] p-3">
                        <div className="flex items-start gap-3 border-l-2 border-gold-500 bg-forest-950/95 p-3 text-cream-100 shadow-xl backdrop-blur-sm">
                            {activePlace.imageUrl && (
                                <img
                                    src={activePlace.imageUrl}
                                    alt=""
                                    className="h-12 w-12 shrink-0 rounded object-cover"
                                />
                            )}
                            <div className="min-w-0">
                                <span
                                    className="block text-[0.58rem] font-semibold uppercase tracking-[0.14em]"
                                    style={{ color: markerColor(activePlace.kind) }}
                                >
                                    {activePlace.kindLabel}
                                </span>
                                <p className="truncate text-sm font-semibold">{activePlace.name}</p>
                                <p className="truncate text-[0.68rem] text-cream-200/70">
                                    {activePlace.kind}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActivePlace(null)}
                                aria-label="Close"
                                className="ml-auto shrink-0 cursor-pointer px-1 text-lg leading-none text-cream-200/70 transition-colors hover:text-cream-50"
                            >
                                &times;
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/*
                The legend. It names the active district and the kinds of
                place marked on it, so a reader can read the map without
                hovering every dot.

                It sits below the map rather than over it, so it never
                covers the part of the country the reader is looking at.
            */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-slate-200 pt-3">
                <p className="display-heading text-sm text-slate-900">
                    {activeDistrict
                        ? isBn
                            ? activeDistrict.nameBn
                            : activeDistrict.name
                        : isBn
                          ? 'বাংলাদেশ'
                          : 'Bangladesh'}
                </p>
                {showMarkers && places.length > 0 && (
                    <span className="text-[0.62rem] uppercase tracking-[0.14em] text-slate-500">
                        {places.length} {isBn ? 'স্থান' : places.length === 1 ? 'place' : 'places'}
                    </span>
                )}
                {showMarkers && places.length > 0 && (
                    <ul className="flex w-full flex-wrap gap-x-3 gap-y-1">
                        {[...new Set(places.map((p) => p.kind))].map((kind) => (
                            <li key={kind} className="flex items-center gap-1.5 text-[0.62rem] text-slate-600">
                                <span
                                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                                    style={{ backgroundColor: markerColor(kind) }}
                                />
                                {kind}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
};

export default BdBangladeshMap;
