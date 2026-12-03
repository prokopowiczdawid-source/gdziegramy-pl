import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { LocateFixed, Plus, Minus, RotateCcw, RotateCw, Layers } from 'lucide-react';
import type { SquadSettings, UserLocation, Venue } from '../core/types';
import {
  buildVenue3DSectorsGeoJSON,
  calculatePrice,
  calculateTravel,
  createGeoCirclePolygon
} from '../core/geoEngine';

// Relative worker URL so both root and subpath deployments (e.g. GitHub Pages) load cleanly
maplibregl.setWorkerUrl('./maplibre-gl-worker.mjs');

interface Props {
  venues: Venue[];
  selectedVenue: Venue | null;
  hoveredVenueId: string | null;
  userOrigin: UserLocation;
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
  venues,
  selectedVenue,
  hoveredVenueId,
  userOrigin,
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
  const [zoomedComplexMode, setZoomedComplexMode] = useState(false);
  const [clickedSectorInfo, setClickedSectorInfo] = useState<{
    name: string;
    specs: string;
    status: string;
  } | null>(null);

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
          'fill-opacity': theme === 'dark' ? 0.1 : 0.06
        }
      });
      map.addLayer({
        id: 'origin-radius-line',
        type: 'line',
        source: 'origin-radius',
        paint: {
          'line-color': '#2563eb',
          'line-width': 2,
          'line-dasharray': [3, 3],
          'line-opacity': 0.65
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
          'line-color': '#d9531e',
          'line-width': 3.5,
          'line-dasharray': [2, 2],
          'line-opacity': 0.9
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
            specs: String(feat.properties.specs),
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
      pitch: 50,
      bearing: -16,
      maxPitch: 72
    });

    mapRef.current = map;

    map.on('load', () => {
      setupCustomLayers(map);
      updateDynamicGeoJSON(map);
    });

    map.on('zoom', () => {
      setZoomedComplexMode(map.getZoom() >= 15.8);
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
        const midLat = (userOrigin.lat + targetVenue.lat) / 2 + 0.003;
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
    el.title = `Twoja ulica: ${userOrigin.label}`;
    el.innerHTML = `<div class="beacon-pulse"></div><div class="beacon-core"></div>`;

    originMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat([userOrigin.lng, userOrigin.lat])
      .addTo(map);

    map.flyTo({
      center: [userOrigin.lng, userOrigin.lat],
      zoom: 12.1,
      pitch: is3DPitch ? 50 : 0,
      duration: 1000
    });
  }, [userOrigin]);

  useEffect(() => {
    if (!sportOverviewTrigger || !mapRef.current) return;
    setClickedSectorInfo(null);
    mapRef.current.flyTo({
      center: [userOrigin.lng, userOrigin.lat],
      zoom: 11.75,
      pitch: is3DPitch ? 48 : 0,
      duration: 900
    });
  }, [sportOverviewTrigger]);

  useEffect(() => {
    if (!focusTrigger || !selectedVenue || !mapRef.current) return;
    setIs3DPitch(true);
    const firstSec = selectedVenue.sectors3D[0];
    if (firstSec) {
      setClickedSectorInfo({
        name: firstSec.name,
        specs: firstSec.specs,
        status: firstSec.status
      });
    }
    mapRef.current.flyTo({
      center: [selectedVenue.lng, selectedVenue.lat],
      zoom: 17.0,
      pitch: 64,
      bearing: -26,
      duration: 1300
    });
  }, [focusTrigger]);

  useEffect(() => {
    if (!panTrigger || !selectedVenue || !mapRef.current) return;
    setClickedSectorInfo(null);
    mapRef.current.flyTo({
      center: [selectedVenue.lng, selectedVenue.lat],
      zoom: Math.max(Math.min(mapRef.current.getZoom(), 15.2), 14.3),
      pitch: is3DPitch ? 56 : 0,
      duration: 900
    });
  }, [panTrigger]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    venues.forEach((venue) => {
      const price = calculatePrice(venue, squad);
      const travel = calculateTravel(userOrigin, venue);
      const isSelected = selectedVenue?.id === venue.id || hoveredVenueId === venue.id;
      const isOsm = venue.id.startsWith('osm-');

      const el = document.createElement('button');
      el.type = 'button';
      el.className = `spatial-pin ${isSelected ? 'is-selected' : ''}`;
      if (isOsm && !isSelected) {
        el.style.padding = '3px 7px';
        el.style.fontSize = '11px';
        el.style.opacity = '0.9';
      }

      const dotColor = isOsm
        ? '#0ea5e9'
        : venue.availabilityState === 'live'
        ? '#10b981'
        : venue.availabilityState === 'schedule'
        ? '#f59e0b'
        : '#0284c7';

      const priceShort =
        price.perPersonPln === 0
          ? '0 zł'
          : isOsm
          ? venue.shortName.slice(0, 14)
          : `${price.perPersonPln} zł/os.`;

      el.innerHTML = `
        <span class="spatial-pin-dot" style="background:${isSelected ? '#ffffff' : dotColor}"></span>
        <span>${priceShort}</span>
        <span style="opacity:0.75; font-weight:600; font-size:10.5px;">· ${travel.carMinutes}m</span>
      `;

      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onSelectVenue(venue.id);
        setClickedSectorInfo(null);
        map.flyTo({
          center: [venue.lng, venue.lat],
          zoom: Math.max(map.getZoom(), 14.5),
          pitch: is3DPitch ? 56 : 0,
          duration: 850
        });
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([venue.lng, venue.lat])
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [venues, selectedVenue, hoveredVenueId, squad, userOrigin, is3DPitch]);

  const togglePitch = () => {
    const map = mapRef.current;
    if (!map) return;
    const next = !is3DPitch;
    setIs3DPitch(next);
    map.easeTo({ pitch: next ? 58 : 0, bearing: next ? -20 : 0, duration: 600 });
  };

  const rotateCamera = (delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ bearing: map.getBearing() + delta, duration: 450 });
  };

  return (
    <div className="map-pane">
      <div ref={containerRef} className="maplibre-canvas-host" />

      {/* Top-Left Radius & Fullscreen Map Toggle */}
      <div className="map-top-left-hud">
        {onToggleFullScreenMap && (
          <button
            type="button"
            className="hud-glass-bar"
            onClick={onToggleFullScreenMap}
            style={{ padding: '5px 11px', fontSize: 11.5, fontWeight: 700, cursor: 'pointer', color: 'var(--ink-primary)' }}
          >
            {fullScreenMap ? '▶ Pokaż listę obiektów' : '◀ Pełny ekran mapy 3D'}
          </button>
        )}

        <div className="hud-glass-bar" role="group" aria-label="Zasięg od Twojej ulicy">
          {[
            { label: 'do 3 km', val: 3 },
            { label: 'do 6 km', val: 6 },
            { label: 'do 12 km', val: 12 },
            { label: 'Całe miasto', val: null }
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

        {(zoomedComplexMode || clickedSectorInfo) && (
          <div
            className="hud-glass-bar"
            style={{ padding: '5px 12px', fontSize: 11.5, fontWeight: 600, gap: 6 }}
          >
            <Layers size={13} style={{ color: 'var(--accent)' }} />
            <span>
              {clickedSectorInfo
                ? `${clickedSectorInfo.name} · ${clickedSectorInfo.status}`
                : 'Widok Brył 3D — kliknij sektor na mapie'}
            </span>
            {clickedSectorInfo && (
              <button
                type="button"
                onClick={() => setClickedSectorInfo(null)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--ink-muted)' }}
              >
                ✕
              </button>
            )}
          </div>
        )}
      </div>

      {/* Right Spatial 3D Camera Controls */}
      <div className="map-controls-dock">
        <div className="glass-control-card">
          <button
            type="button"
            className={`ctrl-icon-btn ${is3DPitch ? 'active' : ''}`}
            onClick={togglePitch}
            title="Przełącz perspektywę 3D / 2D"
          >
            {is3DPitch ? '3D' : '2D'}
          </button>
          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={() => mapRef.current?.zoomIn({ duration: 280 })}
            title="Przybliż"
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={() => mapRef.current?.zoomOut({ duration: 280 })}
            title="Oddal"
          >
            <Minus size={16} />
          </button>
        </div>

        <div className="glass-control-card">
          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={() => rotateCamera(-45)}
            title="Obróć kamerę 3D w lewo"
          >
            <RotateCcw size={15} />
          </button>
          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={() => rotateCamera(45)}
            title="Obróć kamerę 3D w prawo"
          >
            <RotateCw size={15} />
          </button>
          <button
            type="button"
            className="ctrl-icon-btn"
            onClick={() => {
              mapRef.current?.flyTo({
                center: [userOrigin.lng, userOrigin.lat],
                zoom: 13.8,
                pitch: is3DPitch ? 54 : 0,
                duration: 850
              });
            }}
            title="Wróć do mojej ulicy (Blisko mnie)"
          >
            <LocateFixed size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
