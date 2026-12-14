import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';

/**
 * The Bangladesh district map.
 *
 * The map is drawn from the real 64-district boundary set (geoBoundaries
 * gbOpen BGD ADM2, sourced from the Bangladesh Bureau of Statistics and
 * OCHA ROAP, CC BY-IGO 3.0). Every polygon is a genuine administrative
 * boundary â€” not a point marker, not an approximation.
 *
 * Leaflet is used directly rather than through react-leaflet, which matches
 * how the rest of the project talks to the map library and keeps the
 * boundary data out of the main bundle: it is fetched only when this map
 * scrolls into view.
 */

/* The palette the map is drawn in. */
const COLORS = {
    /* The base fill for a district. */
    land: '#A9CDBA',
    /* The fill when a district is hovered. */
    landHover: '#7FB39C',
    /* The fill for the selected district. */
    landSelected: '#E8C46A',
    /* The hairline between two districts. */
    border: '#3F7A65',
    /* The heavier outline of the country as a whole. */
    coast: '#0C332A',
    /* The water and the empty area around the country. */
    water: '#CFE3DB',
};

/**
 * Build the Leaflet panes so the country outline sits above the district
 * fills but below the labels.
 */
function ensurePanes(map) {
    map.createPane('bd-land');
    map.getPane('bd-land').style.zIndex = 250;

    map.createPane('bd-border');
    map.getPane('bd-border').style.zIndex = 420;

    map.createPane('bd-label');
    map.getPane('bd-label').style.zIndex = 460;

    map.createPane('bd-focus');
    map.getPane('bd-focus').style.zIndex = 440;
}

export const BdDistrictMap = ({ districts, lang, t, selectedId, onSelect, onOpen }) => {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const layersRef = useRef(new Map());
    const labelSvgRef = useRef(null);
    const labelNodesRef = useRef([]);
    const labelCleanupRef = useRef(null);
    const countryBoundsRef = useRef(null);
    const [ready, setReady] = useState(false);
    const [zoomedIn, setZoomedIn] = useState(false);
    const [failed, setFailed] = useState(false);
    const isBn = lang === 'bn';

    /*
     * The district lookup the map draws from. The map prefers the boundary
     * file's own copy of the name, and falls back to the database record.
     */
    const byId = useMemo(() => {
        const map = new Map();
        for (const district of districts ?? []) map.set(district.id, district);
        return map;
    }, [districts]);

    /* Create the map once, and tear it down when the component unmounts. */
    useEffect(() => {
        if (!containerRef.current || mapRef.current) return undefined;

        const map = L.map(containerRef.current, {
            center: [23.7, 90.35],
            zoom: 7,
            minZoom: 6,
            maxZoom: 11,
            zoomControl: false,
            attributionControl: false,
            scrollWheelZoom: false,
            /* The map is decorative here; a click should not steal the page scroll. */
            dragging: true,
            tap: false,
            keyboard: true,
        });

        ensurePanes(map);

        L.control.zoom({ position: 'topright' }).addTo(map);
        L.control.attribution({
            position: 'bottomright',
            prefix: false,
        })
            .addAttribution(
                'Districts: geoBoundaries / BBS / OCHA ROAP (CC BY-IGO 3.0)',
            )
            .addTo(map);

        mapRef.current = map;
        setReady(true);

        return () => {
            map.remove();
            mapRef.current = null;
            layersRef.current.clear();
            labelNodesRef.current = [];
            labelSvgRef.current = null;
            labelCleanupRef.current = null;
        };
    }, []);

    /* Load the boundary data and draw the districts. */
    useEffect(() => {
        if (!ready) return undefined;
        let cancelled = false;

        async function load() {
            try {
                const { BD_DISTRICTS, BD_BOUNDS } = await import(
                    '../../data/bdDistricts.js'
                );
                if (cancelled) return;

                const map = mapRef.current;
                if (!map) return;

                const labelNodes = [];
                labelNodesRef.current = [];

                const group = L.geoJSON(BD_DISTRICTS, {
                    pane: 'bd-land',
                    style: () => ({
                        fillColor: COLORS.land,
                        fillOpacity: 1,
                        color: COLORS.border,
                        weight: 0.9,
                        opacity: 0.9,
                    }),
                    onEachFeature(feature, layer) {
                        layersRef.current.set(feature.properties.id, layer);

                        const district = byId.get(feature.properties.id);
                        const name = isBn
                            ? feature.properties.nameBn || district?.nameBn
                            : feature.properties.name;

                        layer.bindTooltip(
                            `<span class="bd-tip-name">${name ?? ''}</span>`,
                            {
                                direction: 'top',
                                offset: [0, -6],
                                sticky: true,
                                className: 'bd-tooltip',
                            },
                        );

                        layer.on({
                            mouseover: () => {
                                if (selectedId !== feature.properties.id) {
                                    layer.setStyle({
                                        fillColor: COLORS.landHover,
                                        fillOpacity: 1,
                                        weight: 1.6,
                                        opacity: 1,
                                    });
                                    layer.bringToFront();
                                }
                                /*
                                 * A district whose name was crowded out of the
                                 * map shows it on hover, so every district can
                                 * still be identified in place.
                                 */
                                labelNodesRef.current
                                    .find(
                                        (node) =>
                                            node.feature.properties.id ===
                                            feature.properties.id,
                                    )
                                    ?.text.classList.remove('bd-label--hidden');
                            },
                            mouseout: () => {
                                if (selectedId !== feature.properties.id) {
                                    layer.setStyle({
                                        fillColor: COLORS.land,
                                        fillOpacity: 1,
                                        color: COLORS.border,
                                        weight: 0.9,
                                        opacity: 0.9,
                                    });
                                }
                                const node = labelNodesRef.current.find(
                                    (entry) =>
                                        entry.feature.properties.id ===
                                        feature.properties.id,
                                );
                                if (node?.text.dataset.crowded === 'yes') {
                                    node.text.classList.add('bd-label--hidden');
                                }
                            },
                            click: () => {
                                onSelect?.(feature.properties.id);
                            },
                        });
                    },
                });

                group.addTo(map);

                /* The national outline, drawn on top of the district fills. */
                L.geoJSON(BD_DISTRICTS, {
                    pane: 'bd-border',
                    interactive: false,
                    style: () => ({
                        fill: false,
                        color: COLORS.coast,
                        weight: 2,
                        opacity: 0.9,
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
                const labelSvg = document.createElementNS(
                    'http://www.w3.org/2000/svg',
                    'svg',
                );
                labelSvg.setAttribute('class', 'bd-label-svg');
                const labelGroup = document.createElementNS(
                    'http://www.w3.org/2000/svg',
                    'g',
                );
                labelSvg.appendChild(labelGroup);

                /*
                 * The 64 districts cannot all carry a visible name at once â€”
                 * around Dhaka the labels would sit on top of each other.
                 * The biggest districts are placed first, and a name is only
                 * drawn where it does not collide with one already placed.
                 * Every district still gets a tooltip on hover and a name in
                 * the search list, so none of them becomes unreachable.
                 */
                const ordered = [...BD_DISTRICTS.features].sort(
                    (a, b) =>
                        (b.properties.area ?? 0) - (a.properties.area ?? 0),
                );

                const placed = [];
                const LABEL_HEIGHT = 11;
                const LABEL_PADDING = 2;

                for (const feature of ordered) {
                    const district = byId.get(feature.properties.id);
                    const name = isBn
                        ? feature.properties.nameBn || district?.nameBn
                        : feature.properties.name;
                    if (!name) continue;

                    const [lng, lat] = feature.properties.label;
                    /*
                     * The overlay's viewBox is expressed in the map's pixel
                     * origin, so the labels are placed with the container
                     * point. A layer point would offset every label by the
                     * pixel origin and push it off the map.
                     */
                    const point = map.latLngToContainerPoint([lat, lng]);
                    const text = document.createElementNS(
                        'http://www.w3.org/2000/svg',
                        'text',
                    );

                    text.setAttribute('class', 'bd-label');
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

                    const collides = placed.some(
                        (other) =>
                            box.left < other.right &&
                            box.right > other.left &&
                            box.top < other.bottom &&
                            box.bottom > other.top,
                    );

                    if (collides) {
                        /*
                         * The name is still kept in the tree, but hidden. The
                         * tooltip carries it instead.
                         */
                        text.setAttribute('class', 'bd-label bd-label--hidden');
                        text.dataset.crowded = 'yes';
                    } else {
                        placed.push(box);
                    }

                    labelGroup.appendChild(text);
                    labelNodes.push({ text, lng, lat, feature });
                }
                labelNodesRef.current = labelNodes;

                const labelPane = map.getPane('bd-label');
                if (labelPane) {
                    labelPane.appendChild(labelSvg);
                    labelSvgRef.current = labelSvg;
                }

                /*
                 * Keep the overlay in step with the map, so the labels move
                 * with the shapes they name.
                 */
                const syncLabels = () => {
                    const size = map.getSize();
                    labelSvg.setAttribute('width', String(size.x));
                    labelSvg.setAttribute('height', String(size.y));
                    /*
                     * The labels are placed with container points, which are
                     * relative to the map container. The overlay therefore
                     * starts its viewBox at the container origin, and the
                     * label positions are recomputed as the map moves.
                     */
                    labelSvg.setAttribute('viewBox', `0 0 ${size.x} ${size.y}`);

                    for (const node of labelNodes) {
                        const point = map.latLngToContainerPoint([
                            node.lat,
                            node.lng,
                        ]);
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
                for (const layer of layersRef.current.values()) {
                    countryBounds.extend(layer.getBounds());
                }
                const bounds = countryBounds.isValid()
                    ? countryBounds
                    : L.latLngBounds(
                          [BD_BOUNDS.minLat, BD_BOUNDS.minLng],
                          [BD_BOUNDS.maxLat, BD_BOUNDS.maxLng],
                      );
                map.fitBounds(bounds, { padding: [10, 10] });
                countryBoundsRef.current = bounds;

                /*
                 * The "whole country" button only appears once the camera
                 * has moved in from the opening view.
                 */
                const trackZoom = () => {
                    setZoomedIn(map.getZoom() > map.getMinZoom() + 0.15);
                };
                map.on('zoomend', trackZoom);

                /*
                 * The fit moved the map, so the labels have to be placed
                 * again against the new pixel origin.
                 */
                syncLabels();

                /* Leaflet needs a nudge when its container changes size. */
                setTimeout(() => {
                    if (cancelled) return;
                    map.invalidateSize();
                    syncLabels();
                }, 120);
            } catch (error) {
                if (!cancelled) setFailed(true);
            }
        }

        load();
        return () => {
            cancelled = true;
            labelCleanupRef.current?.();
            labelCleanupRef.current = null;
            labelSvgRef.current?.remove();
            labelSvgRef.current = null;
        };
    }, [ready, byId, isBn]);

    /* Repaint the selected district whenever the selection changes. */
    useEffect(() => {
        for (const [id, layer] of layersRef.current) {
            const isSelected = id === selectedId;
            layer.setStyle({
                fillColor: isSelected ? COLORS.landSelected : COLORS.land,
                fillOpacity: 1,
                color: isSelected ? COLORS.coast : COLORS.border,
                weight: isSelected ? 2.2 : 0.9,
                opacity: 1,
            });

            /*
             * Leaflet's SVG renderer does not turn a `className` option into
             * a class on the path, so the marker class is set on the element
             * itself. The selected district pulses so it reads as the
             * current selection.
             */
            const element = layer.getElement?.();
            if (element) {
                element.classList.toggle('bd-district--selected', isSelected);
            }

            if (isSelected) {
                layer.bringToFront();
                /*
                 * The selected district always shows its name, even when
                 * its own label was crowded out of the map.
                 */
                const node = labelNodesRef.current.find(
                    (entry) => entry.feature.properties.id === id,
                );
                node?.text.classList.remove('bd-label--hidden');
            }
        }
    }, [selectedId, ready]);

    /*
     * Fly to the selected district. Only done when the selection changes
     * from outside, so hovering a district does not move the map.
     */
    const lastFlownRef = useRef(null);
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !selectedId) return;
        if (lastFlownRef.current === selectedId) return;
        lastFlownRef.current = selectedId;

        const layer = layersRef.current.get(selectedId);
        if (!layer) return;

        /*
         * The selected district is brought into view, but the camera stops
         * short of filling the frame with it. A small district would
         * otherwise fill the whole map and lose the sense of where in the
         * country it sits.
         */
        const bounds = layer.getBounds();
        map.flyToBounds(bounds, {
            padding: [170, 170],
            duration: 0.9,
            maxZoom: 8,
        });
    }, [selectedId, ready]);

    /*
     * Keep the language of the labels in step with the toggle. The text is
     * rewritten in place so the map does not have to be rebuilt.
     */
    useEffect(() => {
        for (const node of labelNodesRef.current) {
            const district = byId.get(node.feature.properties.id);
            const name = isBn
                ? node.feature.properties.nameBn || district?.nameBn
                : node.feature.properties.name;
            if (name) node.text.textContent = name;
        }
    }, [isBn, byId]);

    const selected = selectedId ? byId.get(selectedId) : null;

    return (
        <div className="relative h-full w-full">
            <div
                ref={containerRef}
                data-testid="bd-district-map"
                className="bd-district-map h-full w-full bg-[#CFE3DB] outline-none"
                role="application"
                aria-label={
                    isBn
                        ? 'à¦¬à¦¾à¦‚à¦²à¦¾à¦¦à§‡à¦¶à§‡à¦° à§¬à§ª à¦œà§‡à¦²à¦¾à¦° à¦®à¦¾à¦¨à¦šà¦¿à¦¤à§à¦°'
                        : 'Map of the 64 districts of Bangladesh'
                }
            />

            {failed && (
                <div className="absolute inset-0 flex items-center justify-center bg-cream-50/90 p-6 text-center">
                    <p className="text-sm text-charcoal-600">
                        {isBn
                            ? 'à¦®à¦¾à¦¨à¦šà¦¿à¦¤à§à¦°à¦Ÿà¦¿ à¦à¦–à¦¨ à¦²à§‹à¦¡ à¦•à¦°à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿à¥¤'
                            : 'The map could not be loaded.'}
                    </p>
                </div>
            )}

            {/*
                Once the camera has moved in from the opening view, a control
                appears to pull it back out to the whole country.
            */}
            {zoomedIn && (
                <button
                    type="button"
                    onClick={() => {
                        const bounds = countryBoundsRef.current;
                        const map = mapRef.current;
                        if (!bounds || !map) return;
                        map.flyToBounds(bounds, {
                            padding: [10, 10],
                            duration: 0.8,
                        });
                    }}
                    className="absolute bottom-3 left-3 z-[500] border border-forest-700/25 bg-cream-50/95 px-3 py-2 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-forest-800 transition-colors hover:bg-forest-700 hover:text-cream-50"
                >
                    {t.mapWholeCountry}
                </button>
            )}

            {selected && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 sm:p-5">
                    <div className="pointer-events-auto flex flex-col gap-3 border-l-2 border-gold-500 bg-forest-950/92 p-4 text-cream-100 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                            <p className="display-heading truncate text-lg">
                                {isBn ? selected.nameBn : selected.name}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-cream-200/70">
                                {isBn ? selected.mainAttractionBn : selected.mainAttraction}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => onOpen?.(selected)}
                            className="btn-editorial btn-editorial--gold shrink-0 self-start"
                        >
                            {isBn ? 'à¦—à¦¾à¦‡à¦¡ à¦¦à§‡à¦–à§à¦¨' : 'View guide'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default BdDistrictMap;

