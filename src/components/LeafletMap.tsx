import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  visited?: boolean;
  onClick?: () => void;
}

interface LeafletMapProps {
  center?: [number, number];
  zoom?: number;
  markers?: MapMarker[];
  heightClass?: string;
  theme?: 'light' | 'dark' | 'voyager';
  onMapClick?: (lat: number, lng: number) => void;
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  center = [23.685, 90.3563],
  zoom = 7,
  markers = [],
  heightClass = 'h-[420px]',
  theme = 'voyager',
  onMapClick,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: true,
    });

    const tileUrl =
      theme === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    L.tileLayer(tileUrl, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [theme]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(center, zoom);
  }, [center[0], center[1], zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !onMapClick) return;
    const handler = (e: L.LeafletMouseEvent) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    };
    map.on('click', handler);
    return () => {
      map.off('click', handler);
    };
  }, [onMapClick]);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    markers.forEach((m) => {
      const color = m.visited ? '#006A4E' : '#F42A41';
      const circle = L.circleMarker([m.lat, m.lng], {
        radius: m.visited !== undefined ? 8 : 7,
        fillColor: color,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9,
      });

      const popupContent = `
        <div style="min-width:140px;font-family:'Plus Jakarta Sans',sans-serif;">
          <strong style="font-size:13px;color:#111827;">${m.title}</strong>
          ${m.subtitle ? `<div style="font-size:11px;color:#4B5563;margin-top:2px;">${m.subtitle}</div>` : ''}
        </div>
      `;
      circle.bindPopup(popupContent);

      if (m.onClick) {
        circle.on('click', () => m.onClick?.());
      }

      circle.addTo(group);
    });
  }, [markers]);

  return (
    <div
      ref={containerRef}
      data-testid="leaflet-map"
      className={`w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 ${heightClass}`}
    />
  );
};
