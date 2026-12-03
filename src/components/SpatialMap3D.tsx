import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import {
  LocateFixed,
  Plus,
  Minus,
  RotateCcw,
  RotateCw,
  Maximize2,
  Minimize2,
  Layers
} from 'lucide-react';
import type {
  LangCode,
  PlayDateFilter,
  SquadSettings,
  UserLocation,
  Venue
} from '../core/types';
import {
  buildVenue3DSectorsGeoJSON,
  calculateTravel,
  createGeoCirclePolygon
} from '../core/geoEngine';
import { evaluateCardPricing } from '../core/cardValidator';
import { UI_TEXT } from '../core/i18n';
import { evaluateVenueAvailability } from '../core/scheduleEngine';

maplibregl.setWorkerUrl('./maplibre-gl-worker.mjs');

interface Props {
  lang: LangCode;
  venues: Venue[];
  selectedVenue: Venue | null;
  hoveredVenueId: string | null;
  userOrigin: UserLocation;
  playDate: PlayDateFilter;
  squad: SquadSettings;
  theme: 'light' | 'dark';
  focusTrigger: number;
  panTrigger?: number;
  sportOverviewTrigger?: number;
  fullScreenMap?: boolean;
  onToggleFullScreenMap?: () => void;
  onSelectVenue: (id: string) => void;
  onChangeRadius: (km: number | null) => void;
}

function resolveMapStyleUrl(mode: 'light' | 'dark'): string {
  const isLocalDev =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  if (isLocalDev) {
    return `${window.location.origin}/openfreemap/styles/${mode === 'dark' ? 'dark' : 'liberty'}`;
  }
  return `https://tiles.openfreemap.org/styles/${mode === 'dark' ? 'dark' : 'liberty'}`;
}

export const SpatialMap3D: React.FC<Props> = ({
  lang,
  venues,
  selectedVenue,
  hoveredVenueId,
  userOrigin,
  playDate,
  squad,
  theme,
  focusTrigger,
  panTrigger = 0,
  sportOverviewTrigger = 0,
  fullScreenMap,
  onToggleFullScreenMap,
  onSelectVenue,
  onChangeRadius
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const originMarkerRef = useRef<maplibregl.Marker | null>(null);
  const [is3DPitch, setIs3DPitch] = useState(true);
  const [clickedSectorInfo, setClickedSectorInfo] = useState<{
    name: string;
    status: string;
  } | null>(null);

  const t = UI_TEXT[lang];

  const setupCustomLayers = (map: maplibregl.Map) => {
    const styleLayers = map.getStyle()?.layers || [];
    const hasBuilding3D = styleLayers.some((l) => l.type === 'fill-extrusion');
    if (!hasBuilding3D) {
      const sources = map.getStyle()?.sources || {};
      const vectorSourceKey = Object.keys(sources).find((k) => sources[k].type === 'vector');
      if (vectorSourceKey && !map.getLayer('city-3d-buildings')) {
        try {
          map.addLayer({
            id: 'city-3d-buildings',
            source: vectorSourceKey,
            'source-layer': 'building',
            type: 'fill-extrusion',
            minzoom: 13,
            paint: {
              'fill-extrusion-color': theme === 'dark' ? '#1e293b' : '#d8dee6',
              'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 15],
              'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
              'fill-extrusion-opacity': 0.8
            }
          });
        } catch {
          // Ignore if source-layer schema differs
        }
      }
    }

    if (!map.getSource('origin-radius')) {
      map.addSource('origin-radius', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] }
      });
      map.addLayer({
        id: 'origin-radius-fill',
        type: 'fill',
        source: 'origin-radius',
        paint: {
          'fill-color': '#2563eb',
          'fill-opacity': theme === 'dark' ? 0.08 : 0.05
        }
      });
      map.addLayer({
        id: 'origin-radius-line',
        type: 'line',
        source: 'origin-radius',
        paint: {
          'line-color': '#2563eb',
          'line-width': 1.8,
          'line-dasharray': [3, 3],
          'line-opacity': 0.55
        }
      });
    }

    if (!map.getSource('active-route')) {
      map.addSource('active-route', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] }
      });
      map.addLayer({
        id: 'active-route-line',
        type: 'line',
        source: 'active-route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#2563eb',
          'line-width': 3,
          'line-dasharray': [2, 2.5],
          'line-opacity': 0.8
        }
      });
    }

    if (!map.getSource('venue-sectors-3d')) {
      map.addSource('venue-sectors-3d', {
        type: 'geojson',
        data: buildVenue3DSectorsGeoJSON(venues)
      });
      map.addLayer({
        id: 'venue-sectors-3d-extrusion',
        type: 'fill-extrusion',
        source: 'venue-sectors-3d',
        minzoom: 14,
        paint: {
          'fill-extrusion-color': ['get', 'color'],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': 0.9
        }
      });

      map.on('click', 'venue-sectors-3d-extrusion', (e) => {
        const feat = e.features?.[0];
        if (feat?.properties) {
          setClickedSectorInfo({
            name: String(feat.properties.name),
            status: String(feat.properties.status)
          });
          if (feat.properties.venueId) {
            onSelectVenue(String(feat.properties.venueId));
          }
        }
      });
    }
  };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: resolveMapStyleUrl(theme),
      center: [userOrigin.lng, userOrigin.lat],
      zoom: 12.0,
      pitch: 48,
      bearing: -14,
      maxPitch: 72
    });

    mapRef.current = map;

    map.on('load', () => {
      setupCustomLayers(map);
      updateDynamicGeoJSON(map);
    });

    const ro = new ResizeObserver(() => map.resize());
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(resolveMapStyleUrl(theme));
    map.once('styledata', () => {
      setupCustomLayers(map);
      updateDynamicGeoJSON(map);
    });
  }, [theme]);

  const updateDynamicGeoJSON = (map: maplibregl.Map) => {
    const radiusSrc = map.getSource('origin-radius') as maplibregl.GeoJSONSource | undefined;
    if (radiusSrc) {
      if (squad.maxRadiusKm) {
        const ring = createGeoCirclePolygon(userOrigin.lng, userOrigin.lat, squad.maxRadiusKm);
        radiusSrc.setData({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: { type: 'Polygon', coordinates: [ring] }
            }
          ]
        });
      } else {
        radiusSrc.setData({ type: 'FeatureCollection', features: [] });
      }
    }

    const routeSrc = map.getSource('active-route') as maplibregl.GeoJSONSource | undefined;
    const targetVenue = venues.find((v) => v.id === hoveredVenueId) || selectedVenue;

    if (routeSrc) {
      if (targetVenue) {
        const midLng = (userOrigin.lng + targetVenue.lng) / 2;
        const midLat = (userOrigin.lat + targetVenue.lat) / 2 + 0.0025;
        routeSrc.setData({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: [
                  [userOrigin.lng, userOrigin.lat],
                  [midLng, midLat],
                  [targetVenue.lng, targetVenue.lat]
                ]
              }
            }
          ]
        });
      } else {
        routeSrc.setData({ type: 'FeatureCollection', features: [] });
      }
    }

    const sectorsSrc = map.getSource('venue-sectors-3d') as maplibregl.GeoJSONSource | undefined;
    if (sectorsSrc) {
      sectorsSrc.setData(buildVenue3DSectorsGeoJSON(venues));
    }
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    updateDynamicGeoJSON(map);
  }, [venues, selectedVenue, hoveredVenueId, userOrigin, squad.maxRadiusKm]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    originMarkerRef.current?.remove();
    const el = document.createElement('div');
    el.className = 'user-origin-beacon';
    el.title = userOrigin.label;
    el.innerHTML = `<div class="beacon-pulse"></div><div class="beacon-core"></div>`;

    originMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat([userOrigin.lng, userOrigin.lat])
      .addTo(map);

    map.flyTo({
      center: [userOrigin.lng, userOrigin.lat],
      zoom: 12.1,
      pitch: is3DPitch ? 48 : 0,
      duration: 950
    });
  }, [userOrigin]);

  useEffect(() => {
    if (!sportOverviewTrigger || !mapRef.current) return;
    setClickedSectorInfo(null);
    mapRef.current.flyTo({
      center: [userOrigin.lng, userOrigin.lat],
      zoom: 11.8,
      pitch: is3DPitch ? 48 : 0,
      duration: 850
    });
  }, [sportOverviewTrigger]);

  useEffect(() => {
    if (!focusTrigger || !selectedVenue || !mapRef.current) return;
    setIs3DPitch(true);
    const firstSec = selectedVenue.sectors3D[0];
    if (firstSec) {
      setClickedSectorInfo({
        name: firstSec.name,
        status: firstSec.status
      });
    }
    mapRef.current.flyTo({
      center: [selectedVenue.lng, selectedVenue.lat],
      zoom: 17.0,
      pitch: 64,
      bearing: -24,
      duration: 1200
    });
  }, [focusTrigger]);

  useEffect(() => {
    if (!panTrigger || !selectedVenue || !mapRef.current) return;
    setClickedSectorInfo(null);
    mapRef.current.flyTo({
      center: [selectedVenue.lng, selectedVenue.lat],
      zoom: Math.max(Math.min(mapRef.current.getZoom(), 15.2), 14.2),
      pitch: is3DPitch ? 54 : 0,
      duration: 850
    });
  }, [panTrigger]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    let openRendered = 0;
    venues.forEach((venue) => {
      const avail = evaluateVenueAvailability(venue, playDate, lang);
      const isSelected = selectedVenue?.id === venue.id || hoveredVenueId === venue.id;

      if (!avail.isOpen && !isSelected) return;
      if (!isSelected && openRendered >= 48) return;
      if (avail.isOpen) openRendered++;

      const price = evaluateCardPricing(venue, squad, lang);
      const travel = calculateTravel(userOrigin, venue);

      const el = document.createElement('button');
      el.type = 'button';
      el.className = `spatial-pin ${isSelected ? 'is-selected' : ''} ${!avail.isOpen ? 'is-closed' : ''}`;
      el.title = `${venue.name} · ${travel.carMinutes} min`;

      const freeWithCard =
        venue.pricingMode === 'free' ||
        (venue.pricingMode === 'person' &&
          price.cardAccepted &&
          squad.activeCard !== 'none' &&
          squad.sportCards > 0 &&
          price.perPersonPln === 0);

      const label = freeWithCard
        ? '0 zł'
        : price.priceVerified === false
        ? venue.shortName.slice(0, 13)
        : `${price.perPersonPln} zł`;

      const unitSuffix = lang === 'en' ? '/pp' : '/os.';
      const selectedLabelText =
        label === '0 zł' || price.priceVerified === false || venue.pricingMode === 'person'
          ? label
          : `${label}${unitSuffix}`;
      el.innerHTML = isSelected
        ? `<span>${selectedLabelText}</span><span style="opacity:0.86; font-weight:600; font-size:11px;">· ${travel.carMinutes} min</span>`
        : `<span class="spatial-pin-dot"></span><span>${label}</span>`;

      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onSelectVenue(venue.id);
        setClickedSectorInfo(null);
        map.flyTo({
          center: [venue.lng, venue.lat],
          zoom: Math.max(map.getZoom(), 14.3),
          pitch: is3DPitch ? 54 : 0,
          duration: 800
        });
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([venue.lng, venue.lat])
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [venues, selectedVenue, hoveredVenueId, playDate, squad, userOrigin, is3DPitch, lang]);

  const togglePitch = () => {
    const map = mapRef.current;
    if (!map) return;
    const next = !is3DPitch;
    setIs3DPitch(next);
    map.easeTo({ pitch: next ? 54 : 0, bearing: next ? -16 : 0, duration: 550 });
  };

  const rotateCamera = (delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ bearing: map.getBearing() + delta, duration: 400 });
  };

  return (
    <div className="map-pane">
      <div ref={containerRef} className="maplibre-canvas-host" />

      {/* Minimalist Top-Left Radius Pill */}
      <div className="map-top-left-hud">
        {onToggleFullScreenMap && (
          <button
            type="button"
            className="hud-glass-bar"
            onClick={onToggleFullScreenMap}
            style={{
              width: 34,
              height: 34,
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'var(--ink-primary)'
            }}
            title={
              fullScreenMap
                ? lang === 'en'
                  ? 'Show list panel'
                  : 'Pokaż listę obiektów'
                : lang === 'en'
                ? 'Expand map full screen'
                : 'Rozwiń mapę na pełny ekran'
            }
          >
            {fullScreenMap ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        )}

        <div className="hud-glass-bar" role="group" aria-label={lang === 'en' ? 'Radius' : 'Zasięg'}>
          {[
            { label: t.allCity, val: null },
            { label: t.within5km, val: 5 },
            { label: t.within10km, val: 10 }
          ].map((opt) => (
            <button
              key={String(opt.val)}
              type="button"
              className={`hud-seg-btn ${squad.maxRadiusKm === opt.val ? 'active' : ''}`}
              onClick={() => onChangeRadius(opt.val)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {clickedSectorInfo && (
          <div
            className="hud-glass-bar"
            style={{ padding: '5px 12px', fontSize: 11.5, fontWeight: 600, gap: 6 }}
          >
            <Layers size={13} style={{ color: 'var(--accent)' }} />
            <span>
              {clickedSectorInfo.name} · {clickedSectorInfo.status}
            </span>
            <button
              type="button"
              onClick={() => setClickedSectorInfo(null)}
              style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--ink-muted)' }}
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Minimalist Right 3D Controls */}
      <div className="map-controls-dock">
        <div className="glass-control-card">
          <button
            type="button"
            className={`ctrl-icon-btn ${is3DPitch ? 'active' : ''}`}
            onClick={togglePitch}
            title={lang === 'en' ? '3D / 2D camera' : 'Widok 3D / 2D'}
          >
            {is3DPitch ? '3D' : '2D'}
          </button>
          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
            title={lang === 'en' ? 'Zoom in' : 'Przybliż'}
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
            title={lang === 'en' ? 'Zoom out' : 'Oddal'}
          >
            <Minus size={16} />
          </button>
          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={() => rotateCamera(45)}
            title={lang === 'en' ? 'Rotate 3D view' : 'Obróć kamerę 3D'}
          >
            <RotateCw size={15} />
          </button>
          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={() => rotateCamera(-45)}
            title={lang === 'en' ? 'Rotate opposite' : 'Obróć w drugą stronę'}
          >
            <RotateCcw size={15} />
          </button>
          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={() => {
              mapRef.current?.flyTo({
                center: [userOrigin.lng, userOrigin.lat],
                zoom: 12.2,
                pitch: is3DPitch ? 48 : 0,
                duration: 800
              });
            }}
            title={lang === 'en' ? 'Center on my address' : 'Wróć do mojej ulicy'}
          >
            <LocateFixed size={15} />
          </button>
        </div>
      </div>
    </div>
  );
};
