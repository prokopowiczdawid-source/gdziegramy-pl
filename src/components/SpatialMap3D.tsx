import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { escapeHtml } from '../core/security';
import {
  LocateFixed,
  Plus,
  Minus,
  RotateCcw,
  RotateCw,
  Maximize2,
  Minimize2,
  Layers,
  Trees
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
  onTogglePublicFree?: () => void;
  onMapAvailabilityChange?: (unavailable: boolean) => void;
  onCollapseMap?: () => void;
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    if (!window.WebGLRenderingContext) return false;
    const canvas = document.createElement('canvas');
    return Boolean(
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
        canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
        canvas.getContext('experimental-webgl')
    );
  } catch {
    return false;
  }
}

function lngLatToTileFloat(lng: number, lat: number, zoom: number): { x: number; y: number } {
  const n = Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const y =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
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
  onChangeRadius,
  onTogglePublicFree,
  onMapAvailabilityChange,
  onCollapseMap
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const originMarkerRef = useRef<maplibregl.Marker | null>(null);
  const [is3DPitch, setIs3DPitch] = useState(true);
  const [viewportTick, setViewportTick] = useState(0);
  const [webglUnavailable, setWebglUnavailable] = useState(() => !detectWebGLSupport());
  const [zoom2d, setZoom2d] = useState(12);
  const venuesRef = useRef(venues);
  venuesRef.current = venues;
  const is3DPitchRef = useRef(is3DPitch);
  is3DPitchRef.current = is3DPitch;
  const latestStateRef = useRef({
    venues,
    selectedVenue,
    hoveredVenueId,
    playDate,
    squad,
    userOrigin,
    lang
  });
  latestStateRef.current = {
    venues,
    selectedVenue,
    hoveredVenueId,
    playDate,
    squad,
    userOrigin,
    lang
  };
  const [clickedSectorInfo, setClickedSectorInfo] = useState<{
    name: string;
    status: string;
  } | null>(null);

  const t = UI_TEXT[lang];

  const getVenuePinDisplay = (
    venue: Venue,
    isSelected: boolean,
    curSquad = squad,
    curLang = lang
  ) => {
    const price = evaluateCardPricing(venue, curSquad, curLang);
    const isPublicFree = venue.pricingMode === 'free' || venue.categoryType === 'public_free';

    const basePinPrice =
      venue.pricingMode === 'court'
        ? Math.round(venue.basePricePln / Math.max(1, curSquad.players))
        : venue.basePricePln;

    const label = isPublicFree
      ? curLang === 'en'
        ? 'Public · 0 zł'
        : 'Publiczne · 0 zł'
      : price.priceVerified === false
      ? venue.shortName.slice(0, 12)
      : `${basePinPrice} zł`;

    const cardMiniBadge =
      !isPublicFree && price.cardBenefitApplied
        ? `${price.perPersonPln} zł`
        : null;

    const color = isSelected
      ? isPublicFree
        ? '#15803d'
        : '#ea580c'
      : isPublicFree
      ? '#16a34a'
      : cardMiniBadge
      ? '#0f172a'
      : price.priceVerified === false
      ? '#0284c7'
      : '#0f172a';

    return { price, isPublicFree, label, cardMiniBadge, color };
  };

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

    if (!map.getSource('venue-all-dots')) {
      map.addSource('venue-all-dots', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] }
      });
      map.addLayer({
        id: 'venue-dots-layer',
        type: 'circle',
        source: 'venue-all-dots',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 4.5, 12.5, 6.2, 15, 8.2],
          'circle-color': ['get', 'color'],
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 2,
          'circle-opacity': 0.95
        }
      });

      map.on('mouseenter', 'venue-dots-layer', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'venue-dots-layer', () => {
        map.getCanvas().style.cursor = '';
      });
      map.on('click', 'venue-dots-layer', (e) => {
        const feat = e.features?.[0];
        const vid = feat?.properties?.id ? String(feat.properties.id) : '';
        if (!vid) return;
        onSelectVenue(vid);
        setClickedSectorInfo(null);
        const target = venuesRef.current.find((v) => v.id === vid);
        if (target) {
          map.flyTo({
            center: [target.lng, target.lat],
            zoom: Math.max(map.getZoom(), 14.3),
            pitch: is3DPitchRef.current ? 54 : 0,
            duration: 800
          });
        }
      });
    }
  };

  useEffect(() => {
    onMapAvailabilityChange?.(webglUnavailable);
  }, [webglUnavailable, onMapAvailabilityChange]);

  useEffect(() => {
    if (webglUnavailable || !containerRef.current || mapRef.current) return;

    let map: maplibregl.Map | null = null;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: resolveMapStyleUrl(theme),
        center: [userOrigin.lng, userOrigin.lat],
        zoom: 12.0,
        pitch: 48,
        bearing: -14,
        maxPitch: 72
      });
    } catch {
      setWebglUnavailable(true);
      onMapAvailabilityChange?.(true);
      return;
    }

    mapRef.current = map;

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglUnavailable(true);
      onMapAvailabilityChange?.(true);
    };

    try {
      map.getCanvas().addEventListener('webglcontextlost', handleContextLost, false);
    } catch {
      // Ignore if canvas unavailable
    }

    map.on('load', () => {
      if (!map) return;
      setupCustomLayers(map);
      updateDynamicGeoJSON(map);
      setViewportTick((t) => t + 1);
    });

    map.on('moveend', () => {
      setViewportTick((t) => t + 1);
    });

    const ro = new ResizeObserver(() => map?.resize());
    ro.observe(containerRef.current);

    return () => {
      try {
        map?.getCanvas().removeEventListener('webglcontextlost', handleContextLost);
      } catch {
        // Ignore cleanup errors
      }
      ro.disconnect();
      map?.remove();
      mapRef.current = null;
    };
  }, [webglUnavailable]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(resolveMapStyleUrl(theme));
    map.once('styledata', () => {
      setupCustomLayers(map);
      updateDynamicGeoJSON(map);
      setViewportTick((t) => t + 1);
    });
  }, [theme]);

  const updateDynamicGeoJSON = (map: maplibregl.Map) => {
    const cur = latestStateRef.current;
    const radiusSrc = map.getSource('origin-radius') as maplibregl.GeoJSONSource | undefined;
    if (radiusSrc) {
      if (cur.squad.maxRadiusKm) {
        const ring = createGeoCirclePolygon(
          cur.userOrigin.lng,
          cur.userOrigin.lat,
          cur.squad.maxRadiusKm
        );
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
    const targetVenue =
      cur.venues.find((v) => v.id === cur.hoveredVenueId) || cur.selectedVenue;

    if (routeSrc) {
      if (targetVenue) {
        const midLng = (cur.userOrigin.lng + targetVenue.lng) / 2;
        const midLat = (cur.userOrigin.lat + targetVenue.lat) / 2 + 0.0025;
        routeSrc.setData({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: [
                  [cur.userOrigin.lng, cur.userOrigin.lat],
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
      sectorsSrc.setData(buildVenue3DSectorsGeoJSON(cur.venues));
    }

    const dotsSrc = map.getSource('venue-all-dots') as maplibregl.GeoJSONSource | undefined;
    if (dotsSrc) {
      const features = cur.venues
        .filter((venue) => {
          const isSelected =
            cur.selectedVenue?.id === venue.id || cur.hoveredVenueId === venue.id;
          if (isSelected) return true;
          return evaluateVenueAvailability(venue, cur.playDate, cur.lang).isOpen;
        })
        .map((venue) => {
          const isSelected =
            cur.selectedVenue?.id === venue.id || cur.hoveredVenueId === venue.id;
          const { color, label } = getVenuePinDisplay(
            venue,
            isSelected,
            cur.squad,
            cur.lang
          );
          return {
            type: 'Feature' as const,
            properties: {
              id: venue.id,
              name: venue.name,
              label,
              color,
              selected: isSelected ? 1 : 0
            },
            geometry: {
              type: 'Point' as const,
              coordinates: [venue.lng, venue.lat]
            }
          };
        });
      dotsSrc.setData({ type: 'FeatureCollection', features });
    }
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (map.getSource('venue-all-dots')) {
      updateDynamicGeoJSON(map);
    }
  }, [venues, selectedVenue, hoveredVenueId, userOrigin, squad, playDate, lang]);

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

    const openEligible = venues.filter((venue) => {
      const isSelected = selectedVenue?.id === venue.id || hoveredVenueId === venue.id;
      if (isSelected) return true;
      return evaluateVenueAvailability(venue, playDate, lang).isOpen;
    });

    const bounds = map.getBounds();
    const lngPad = bounds ? (bounds.getEast() - bounds.getWest()) * 0.12 : 0;
    const latPad = bounds ? (bounds.getNorth() - bounds.getSouth()) * 0.12 : 0;

    const inViewport = bounds
      ? openEligible.filter((v) => {
          if (selectedVenue?.id === v.id || hoveredVenueId === v.id) return true;
          return (
            v.lng >= bounds.getWest() - lngPad &&
            v.lng <= bounds.getEast() + lngPad &&
            v.lat >= bounds.getSouth() - latPad &&
            v.lat <= bounds.getNorth() + latPad
          );
        })
      : openEligible;

    // Pick prioritized + geographically spread viewport pills (all remaining city venues still render on venue-dots-layer)
    const MAX_DOM_PILLS = inViewport.length > 90 ? 34 : 58;
    let pillVenues: Venue[];
    if (inViewport.length <= MAX_DOM_PILLS) {
      pillVenues = inViewport;
    } else {
      const pinnedIds = new Set<string>();
      const out: Venue[] = [];
      const add = (v: Venue) => {
        if (!pinnedIds.has(v.id)) {
          pinnedIds.add(v.id);
          out.push(v);
        }
      };
      inViewport.forEach((v) => {
        if (selectedVenue?.id === v.id || hoveredVenueId === v.id) add(v);
      });
      inViewport.slice(0, 14).forEach(add);
      const rest = inViewport.filter((v) => !pinnedIds.has(v.id));
      const slotsLeft = Math.max(0, MAX_DOM_PILLS - out.length);
      if (slotsLeft > 0 && rest.length > 0) {
        const step = rest.length / slotsLeft;
        for (let i = 0; i < slotsLeft; i++) {
          const item = rest[Math.min(rest.length - 1, Math.floor(i * step))];
          if (item) add(item);
        }
      }
      pillVenues = out;
    }

    const miniCardSvg = `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`;
    const miniTreeSvg = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19v-8"/><path d="M8 14l4-4 4 4"/><path d="M9 9l3-4 3 4"/><path d="M5 19h14"/></svg>`;

    pillVenues.forEach((venue) => {
      const avail = evaluateVenueAvailability(venue, playDate, lang);
      const isSelected = selectedVenue?.id === venue.id || hoveredVenueId === venue.id;
      const { price, isPublicFree, label, cardMiniBadge } = getVenuePinDisplay(venue, isSelected);
      const travel = calculateTravel(userOrigin, venue);

      const el = document.createElement('button');
      el.type = 'button';
      el.className = `spatial-pin ${isSelected ? 'is-selected' : ''} ${isPublicFree ? 'is-public-free' : ''} ${!avail.isOpen ? 'is-closed' : ''}`;
      el.title = cardMiniBadge
        ? `${venue.name} · ${label} (${cardMiniBadge} z kartą) · ${travel.carMinutes} min`
        : `${venue.name} · ${travel.carMinutes} min`;

      const unitSuffix = lang === 'en' ? '/pp' : '/os.';
      const selectedLabelText =
        isPublicFree || price.priceVerified === false || venue.pricingMode === 'person'
          ? label
          : `${label}${unitSuffix}`;
      const cardTagHtml = cardMiniBadge
        ? `<span class="spatial-pin-card-tag">${miniCardSvg}<span>${escapeHtml(cardMiniBadge)}</span></span>`
        : '';

      const prefixIcon = isPublicFree ? miniTreeSvg : `<span class="spatial-pin-dot"></span>`;

      el.innerHTML = isSelected
        ? `${isPublicFree ? miniTreeSvg : ''}<span>${escapeHtml(selectedLabelText)}</span>${cardTagHtml}<span style="opacity:0.86; font-weight:600; font-size:11px;">· ${travel.carMinutes} min</span>`
        : `${prefixIcon}<span>${escapeHtml(label)}</span>${cardTagHtml}`;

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
  }, [venues, selectedVenue, hoveredVenueId, playDate, squad, userOrigin, is3DPitch, lang, viewportTick]);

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

  const centerLat2d = selectedVenue?.lat ?? userOrigin.lat;
  const centerLng2d = selectedVenue?.lng ?? userOrigin.lng;
  const centerTile2d = lngLatToTileFloat(centerLng2d, centerLat2d, zoom2d);
  const originTile2d = lngLatToTileFloat(userOrigin.lng, userOrigin.lat, zoom2d);
  const baseTileX = Math.floor(centerTile2d.x);
  const baseTileY = Math.floor(centerTile2d.y);
  const fracX = centerTile2d.x - baseTileX;
  const fracY = centerTile2d.y - baseTileY;
  const maxTileIdx = Math.pow(2, zoom2d);

  return (
    <div className="map-pane">
      {webglUnavailable ? (
        <div
          className="fallback-2d-stage"
          role="region"
          aria-label={lang === 'en' ? '2D Sports Map' : 'Mapa obiektów 2D'}
        >
          {/* 3x3 OSM 2D Tile Grid over subtle coordinate grid backdrop */}
          <div className="fallback-2d-grid-bg" />
          <div className="fallback-2d-tiles" aria-hidden="true">
            {[-1, 0, 1].map((dy) =>
              [-1, 0, 1].map((dx) => {
                const tx = (((baseTileX + dx) % maxTileIdx) + maxTileIdx) % maxTileIdx;
                const ty = baseTileY + dy;
                if (ty < 0 || ty >= maxTileIdx) return null;
                const leftPx = (dx - fracX) * 256;
                const topPx = (dy - fracY) * 256;
                return (
                  <img
                    key={`${zoom2d}-${tx}-${ty}`}
                    src={`https://tile.openstreetmap.org/${zoom2d}/${tx}/${ty}.png`}
                    alt=""
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    style={{
                      position: 'absolute',
                      left: `calc(50% + ${leftPx}px)`,
                      top: `calc(50% + ${topPx}px)`,
                      width: 256,
                      height: 256,
                      opacity: theme === 'dark' ? 0.55 : 0.9,
                      filter: theme === 'dark' ? 'invert(0.9) hue-rotate(180deg)' : 'none',
                      pointerEvents: 'none',
                      userSelect: 'none'
                    }}
                  />
                );
              })
            )}
          </div>

          {/* Origin Blue Beacon */}
          <div
            className="user-origin-beacon"
            style={{
              position: 'absolute',
              left: `calc(50% + ${(originTile2d.x - centerTile2d.x) * 256}px)`,
              top: `calc(50% + ${(originTile2d.y - centerTile2d.y) * 256}px)`,
              transform: 'translate(-50%, -50%)',
              zIndex: 8,
              pointerEvents: 'none'
            }}
          >
            <div className="beacon-pulse" />
            <div className="beacon-core" />
          </div>

          {/* Interactive 2D Clickable Pins */}
          {venues.slice(0, 28).map((venue) => {
            const tilePos = lngLatToTileFloat(venue.lng, venue.lat, zoom2d);
            const offsetX = (tilePos.x - centerTile2d.x) * 256;
            const offsetY = (tilePos.y - centerTile2d.y) * 256;
            if (Math.abs(offsetX) > 420 || Math.abs(offsetY) > 320) return null;
            const isSelected = selectedVenue?.id === venue.id || hoveredVenueId === venue.id;
            const { isPublicFree, label, cardMiniBadge } = getVenuePinDisplay(venue, isSelected);
            const travel = calculateTravel(userOrigin, venue);
            return (
              <button
                key={venue.id}
                type="button"
                className={`spatial-pin ${isSelected ? 'is-selected' : ''} ${isPublicFree ? 'is-public-free' : ''}`}
                style={{
                  position: 'absolute',
                  left: `calc(50% + ${offsetX}px)`,
                  top: `calc(50% + ${offsetY}px)`,
                  transform: 'translate(-50%, -100%)',
                  zIndex: isSelected ? 22 : 12
                }}
                title={`${venue.name} · ${travel.carMinutes} min`}
                onClick={() => onSelectVenue(venue.id)}
              >
                <span className="spatial-pin-dot" />
                <span>{label}</span>
                {cardMiniBadge && <span className="spatial-pin-card-tag">{cardMiniBadge}</span>}
              </button>
            );
          })}

          <div className="fallback-2d-banner">
            <span>
              {lang === 'en'
                ? '2D map mode (3D WebGL unavailable)'
                : 'Widok mapy 2D (brak WebGL 3D w przeglądarce)'}
            </span>
            {onCollapseMap && (
              <button
                type="button"
                className="pill-btn"
                style={{ height: 26, padding: '0 10px', fontSize: 11 }}
                onClick={onCollapseMap}
              >
                {lang === 'en' ? 'Show full list' : 'Pokaż pełną listę'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div ref={containerRef} className="maplibre-canvas-host" />
      )}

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
            aria-label={
              fullScreenMap
                ? lang === 'en'
                  ? 'Show list panel'
                  : 'Pokaż listę obiektów'
                : lang === 'en'
                ? 'Expand map full screen'
                : 'Rozwiń mapę na pełny ekran'
            }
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

        {onTogglePublicFree && (
          <div className="hud-glass-bar">
            <button
              type="button"
              id="publicFreeMapToggle"
              className={`hud-seg-btn is-public-toggle ${squad.publicFreeOnly ? 'is-public-active' : ''}`}
              onClick={onTogglePublicFree}
              title={
                lang === 'en'
                  ? 'Show public parks, street workout & outdoor courts (0 zł)'
                  : 'Pokaż miejsca publiczne: boiska w parkach, Orliki i siłownie pod chmurką (0 zł)'
              }
            >
              <Trees size={13} />
              <span>{lang === 'en' ? 'Public 0 zł' : 'Publiczne 0 zł'}</span>
            </button>
          </div>
        )}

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
              aria-label={t.close}
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Minimalist Right Controls (adapts to 2D fallback mode) */}
      <div className="map-controls-dock">
        <div className="glass-control-card">
          {!webglUnavailable && (
            <button
              type="button"
              className={`ctrl-icon-btn ${is3DPitch ? 'active' : ''}`}
              onClick={togglePitch}
              title={lang === 'en' ? '3D / 2D camera' : 'Widok 3D / 2D'}
            >
              {is3DPitch ? '3D' : '2D'}
            </button>
          )}
          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={() =>
              webglUnavailable
                ? setZoom2d((z) => Math.min(16, z + 1))
                : mapRef.current?.zoomIn({ duration: 250 })
            }
            aria-label={lang === 'en' ? 'Zoom in' : 'Przybliż'}
            title={lang === 'en' ? 'Zoom in' : 'Przybliż'}
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={() =>
              webglUnavailable
                ? setZoom2d((z) => Math.max(10, z - 1))
                : mapRef.current?.zoomOut({ duration: 250 })
            }
            aria-label={lang === 'en' ? 'Zoom out' : 'Oddal'}
            title={lang === 'en' ? 'Zoom out' : 'Oddal'}
          >
            <Minus size={16} />
          </button>
          {!webglUnavailable && (
            <>
              <button
                type="button"
                className="ctrl-icon-btn"
                onClick={() => rotateCamera(45)}
                aria-label={lang === 'en' ? 'Rotate 3D view' : 'Obróć kamerę 3D'}
                title={lang === 'en' ? 'Rotate 3D view' : 'Obróć kamerę 3D'}
              >
                <RotateCw size={15} />
              </button>
              <button
                type="button"
                className="ctrl-icon-btn"
                onClick={() => rotateCamera(-45)}
                aria-label={lang === 'en' ? 'Rotate opposite' : 'Obróć w drugą stronę'}
                title={lang === 'en' ? 'Rotate opposite' : 'Obróć w drugą stronę'}
              >
                <RotateCcw size={15} />
              </button>
            </>
          )}
          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={() => {
              if (webglUnavailable) {
                onSelectVenue('');
                setZoom2d(12);
              } else {
                mapRef.current?.flyTo({
                  center: [userOrigin.lng, userOrigin.lat],
                  zoom: 12.2,
                  pitch: is3DPitch ? 48 : 0,
                  duration: 800
                });
              }
            }}
            aria-label={lang === 'en' ? 'Center on my address' : 'Wróć do mojej ulicy'}
            title={lang === 'en' ? 'Center on my address' : 'Wróć do mojej ulicy'}
          >
            <LocateFixed size={15} />
          </button>
        </div>
      </div>
    </div>
  );
};
