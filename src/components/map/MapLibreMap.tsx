import { useEffect, useRef, useMemo, useState, forwardRef, useImperativeHandle } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { Map as MlMap, MapGeoJSONFeature, StyleSpecification } from 'maplibre-gl';
import { Protocol } from 'pmtiles';
import { Crosshair, Loader2 } from 'lucide-react';
import 'maplibre-gl/dist/maplibre-gl.css';
import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useLanguage } from '@/contexts/LanguageContext';
import { isValidMapPosition, resolvePmtilesUrl } from '@/lib/map/basemap';
import phuketPmtilesAsset from '@/assets/map/phuket.pmtiles.asset.json';


// V6 ships a separate module worker; let Vite bundle and publish its exact asset.
maplibregl.setWorkerUrl(mapWorkerUrl);

// ---------- pmtiles protocol registration (once per page) ----------
let protocolRegistered = false;
function ensurePmtilesProtocol() {
  if (protocolRegistered) return;
  const protocol = new Protocol();
  maplibregl.addProtocol('pmtiles', protocol.tile);
  protocolRegistered = true;
}

// ---------- Style resolution ----------
// The bundled asset has a .zip suffix but verified PMTiles v3 bytes. Its protocol
// validates the header at runtime. Neither an archive URL nor a cached
// application shell proves that tiles, labels and current offers work offline.
const PHUKET_PMTILES_URL = resolvePmtilesUrl(
  import.meta.env.VITE_PHUKET_PMTILES_URL,
  phuketPmtilesAsset?.url,
);
const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

function buildPmtilesStyle(pmtilesUrl: string): StyleSpecification {
  // Quiet light style consuming OpenMapTiles schema from a local pmtiles archive.
  // tilemaker --output phuket.mbtiles (default profile) produces this schema.
  return {
    version: 8,
    glyphs: `${window.location.origin}/map-glyphs/noto-sans-regular/{range}.pbf?fontstack={fontstack}`,
    sources: {
      omt: {
        type: 'vector',
        url: `pmtiles://${pmtilesUrl}`,
        attribution: '© OpenStreetMap contributors',
      },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#F2EFE9' } },
      {
        id: 'water',
        type: 'fill',
        source: 'omt',
        'source-layer': 'water',
        paint: { 'fill-color': '#C9D7E4' },
      },
      {
        id: 'landcover',
        type: 'fill',
        source: 'omt',
        'source-layer': 'landcover',
        paint: { 'fill-color': '#E4E8D8', 'fill-opacity': 0.6 },
      },
      {
        id: 'landuse',
        type: 'fill',
        source: 'omt',
        'source-layer': 'landuse',
        paint: { 'fill-color': '#ECE7DC', 'fill-opacity': 0.5 },
      },
      {
        id: 'roads',
        type: 'line',
        source: 'omt',
        'source-layer': 'transportation',
        paint: {
          'line-color': '#B6AFA1',
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.4, 14, 2, 18, 6],
        },
      },
      {
        id: 'buildings',
        type: 'fill',
        source: 'omt',
        'source-layer': 'building',
        minzoom: 13,
        paint: { 'fill-color': '#E6DFD1', 'fill-outline-color': '#C9C0AE' },
      },
      {
        id: 'place-labels',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'place',
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': 12,
        },
        paint: { 'text-color': '#1C1916', 'text-halo-color': '#F7F5F1', 'text-halo-width': 1.2 },
      },
    ],

  };
}

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  /** Hex color for marker fill */
  color?: string;
  /** Emoji or short text rendered as marker label */
  icon?: string;
  /** Used for accessibility / title */
  title?: string;
  /** Free-form payload returned in onMarkerClick */
  data?: unknown;
}

export type MapCoverageBounds = readonly [readonly [number, number], readonly [number, number]];

function isWithinCoverage(lat: number, lng: number, bounds?: MapCoverageBounds) {
  return isValidMapPosition(lat, lng) && (!bounds || (
    lng >= bounds[0][0] && lng <= bounds[1][0] && lat >= bounds[0][1] && lat <= bounds[1][1]
  ));
}

export interface MapViewport { lat: number; lng: number; zoom: number }

export interface MapLibreMapProps {
  center: { lat: number; lng: number };
  zoom?: number;
  /** Optional SW/NE [longitude, latitude] coverage. Other callers remain unrestricted. */
  coverageBounds?: MapCoverageBounds;
  markers?: MapMarker[];
  onMarkerClick?: (marker: MapMarker) => void;
  /** Report finished user gestures, not initial fitting or programmatic motion. */
  onUserViewportChange?: (viewport: MapViewport) => void;
  /** Fit bounds to markers when they change. Default true. */
  fitToMarkers?: boolean;
  className?: string;
  /** Disable controls (zoom, geolocate). Default false. */
  minimal?: boolean;
  /** Show large floating "Find me" button (bottom-right). Default true. */
  showLocateButton?: boolean;
  /** Localized label for the locate button. */
  locateLabel?: string;
  /** Id of the currently active marker — visually highlighted with a ring + scale. */
  activeMarkerId?: string;
}

export interface MapLibreMapHandle {
  locate: () => void;
  flyTo: (lat: number, lng: number, zoom?: number) => void;
}

export const MapLibreMap = forwardRef<MapLibreMapHandle, MapLibreMapProps>(function MapLibreMap(
  {
    center,
    zoom = 11,
    markers = [],
    onMarkerClick,
    onUserViewportChange,
    fitToMarkers = true,
    className,
    minimal = false,
    showLocateButton = true,
    locateLabel = 'Найти меня',
    activeMarkerId,
    coverageBounds,
  },
  ref,
) {
  const { language } = useLanguage();
  const ru = language === 'ru';
  const [mapState, setMapState] = useState<'loading' | 'ready' | 'error' | 'unsupported'>('loading');
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine);
  const [retry, setRetry] = useState(0);
  const viewportCallback = useRef(onUserViewportChange);
  useEffect(() => { viewportCallback.current = onUserViewportChange; }, [onUserViewportChange]);
  const fittedPositionsRef = useRef('');
  const validMarkers = useMemo(() => markers.filter((m) => isWithinCoverage(m.lat, m.lng, coverageBounds)), [markers, coverageBounds]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);

  const style = useMemo<string | StyleSpecification>(() => {
    if (PHUKET_PMTILES_URL) {
      ensurePmtilesProtocol();
      return buildPmtilesStyle(PHUKET_PMTILES_URL);
    }
    return OPENFREEMAP_STYLE;
  }, []);

  const showUserPosition = (lat: number, lng: number, accuracy?: number) => {
    if (!isWithinCoverage(lat, lng, coverageBounds)) {
      setLocateError(ru ? 'Вы за пределами доступной карты. Выберите предложение на карте.' : 'You are outside this map’s coverage. Choose an offer on the map.');
      return;
    }
    const map = mapRef.current;
    if (!map) return;
    if (!userMarkerRef.current) {
      const el = document.createElement('div');
      el.style.cssText = `
        width: 18px; height: 18px; border-radius: 9999px;
        background: #1a73e8; border: 3px solid #fff;
        box-shadow: 0 0 0 4px rgba(26,115,232,0.25), 0 2px 6px rgba(0,0,0,0.4);
      `;
      el.setAttribute('aria-label', 'Your location');
      userMarkerRef.current = new maplibregl.Marker({ element: el })
        .setLngLat([lng, lat])
        .addTo(map);
    } else {
      userMarkerRef.current.setLngLat([lng, lat]);
    }
    const targetZoom = accuracy && accuracy > 500 ? 13 : 15;
    map.flyTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), targetZoom), duration: 700 });
  };

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setLocateError(ru ? 'Геолокация недоступна' : 'Location is unavailable');
      return;
    }
    setLocating(true);
    setLocateError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        showUserPosition(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
      },
      (err) => {
        setLocating(false);
        setLocateError(err.code === err.PERMISSION_DENIED ? (ru ? 'Доступ к геолокации запрещён' : 'Location permission denied') : (ru ? 'Не удалось определить местоположение' : 'Could not find your location'));
        setTimeout(() => setLocateError(null), 3000);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  };

  useImperativeHandle(ref, () => ({
    locate,
    flyTo: (lat, lng, z) => {
      if (!isWithinCoverage(lat, lng, coverageBounds)) {
        setLocateError(ru ? 'Эта точка за пределами доступной карты.' : 'This location is outside the map’s coverage.');
        return;
      }
      setLocateError(null);
      const map = mapRef.current;
      if (!map) return;
      map.flyTo({ center: [lng, lat], zoom: z ?? map.getZoom(), duration: 600 });
    },
  }));

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  // Init map; retry is explicit so a network error never causes a reload loop.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    setMapState('loading');
    let map: MlMap;
    try {
      map = new maplibregl.Map({
      container: containerRef.current,
      style,
      center: [center.lng, center.lat],
      zoom,
      ...(coverageBounds ? { maxBounds: [[...coverageBounds[0]], [...coverageBounds[1]]] as [[number, number], [number, number]] } : {}),
      attributionControl: { compact: true },
      });
    } catch (error) {
      // MapLibre can append a canvas before WebGL initialization throws. There
      // is no returned Map instance to remove, so discard only its owned DOM.
      containerRef.current?.replaceChildren();
      const message = error instanceof Error ? error.message : String(error);
      setMapState(/webgl/i.test(message) ? 'unsupported' : 'error');
      return;
    }
    let usingArchive = Boolean(PHUKET_PMTILES_URL);
    let disposed = false;
    let failed = false;
    const timeout = window.setTimeout(() => {
      if (!disposed && !map.loaded()) setMapState('error');
    }, 20000);
    const onReady = () => {
      if (disposed || failed || !map.loaded()) return;
      window.clearTimeout(timeout);
      // Expose non-sensitive render health, not offer data, for production QA.
      const root = containerRef.current?.parentElement;
      if (root && map.getLayer('place-labels')) {
        root.setAttribute('data-map-label-count', String(map.queryRenderedFeatures({ layers: ['place-labels'] }).length));
      }
      setMapState('ready');
    };
    const onError = () => {
      if (usingArchive) {
        usingArchive = false;
        // Bad archive/CORS/range requests must not leave a permanently blank map.
        map.setStyle(OPENFREEMAP_STYLE);
      } else {
        failed = true;
        setMapState('error');
      }
    };
    map.on('load', onReady);
    map.on('idle', onReady);
    map.on('error', onError);
    const onMoveEnd = (event: { originalEvent?: unknown }) => {
      if (!event.originalEvent || !viewportCallback.current) return;
      const position = map.getCenter();
      if (isWithinCoverage(position.lat, position.lng, coverageBounds)) {
        viewportCallback.current({ lat: position.lat, lng: position.lng, zoom: map.getZoom() });
      }
    };
    map.on('moveend', onMoveEnd);

    if (!minimal) {
      map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), 'top-right');
      map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');
    }

    mapRef.current = map;

    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      map.off('load', onReady);
      map.off('idle', onReady);
      map.off('error', onError);
      map.off('moveend', onMoveEnd);
      fittedPositionsRef.current = '';
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [style, retry, coverageBounds?.[0][0], coverageBounds?.[0][1], coverageBounds?.[1][0], coverageBounds?.[1][1]]);

  // Sync markers.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const focusedId = document.activeElement?.getAttribute('data-marker-id');
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    validMarkers.forEach((m) => {
      const isActive = activeMarkerId === m.id;
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', m.title || m.id);
      el.setAttribute('data-marker-id', m.id);
      if (isActive) el.setAttribute('data-active', 'true');
      el.setAttribute('aria-pressed', String(isActive));
      el.title = m.title || m.id;
      const size = isActive ? 48 : 44;
      const ring = isActive
        ? 'box-shadow: 0 0 0 3px hsl(var(--primary)), 0 0 0 6px hsl(var(--background)), 0 4px 10px rgba(0,0,0,0.5);'
        : 'box-shadow: 0 2px 6px rgba(0,0,0,0.4);';
      el.style.cssText = `
        width: ${size}px; height: ${size}px; border-radius: 9999px; cursor: pointer;
        background: ${m.color || 'hsl(var(--primary))'}; color: hsl(var(--primary-foreground)); font-size: ${isActive ? 16 : 14}px;
        display: flex; align-items: center; justify-content: center;
        border: 2px solid rgba(255,255,255,0.95);
        ${ring}
        padding: 0; line-height: 1;
        transition: width 150ms ease, height 150ms ease, box-shadow 150ms ease;
        z-index: ${isActive ? 10 : 1};
      `;
      el.textContent = m.icon || '•';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onMarkerClick?.(m);
      });
      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([m.lng, m.lat])
        .addTo(map);
      markersRef.current.push(marker);
      if (focusedId === m.id) el.focus({ preventScroll: true });
    });

    // Selection must not zoom the map back out after a marker click.
    const positions = validMarkers.map((m) => `${m.id}:${m.lat}:${m.lng}`).join('|');
    if (fitToMarkers && positions !== fittedPositionsRef.current) {
      fittedPositionsRef.current = positions;
      if (validMarkers.length > 1) {
        const bounds = new maplibregl.LngLatBounds();
        validMarkers.forEach((m) => bounds.extend([m.lng, m.lat]));
        map.fitBounds(bounds, { padding: 60, maxZoom: 15, duration: 600 });
      } else if (validMarkers.length === 1) {
        map.flyTo({ center: [validMarkers[0].lng, validMarkers[0].lat], zoom: 14, duration: 600 });
      }
    }
  }, [validMarkers, fitToMarkers, onMarkerClick, activeMarkerId, retry]);

  // React to center prop changes when no markers drive the view.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || markers.length > 0 || !isWithinCoverage(center.lat, center.lng, coverageBounds)) return;
    map.flyTo({ center: [center.lng, center.lat], zoom, duration: 400 });
  }, [center.lat, center.lng, zoom, markers.length, coverageBounds]);

  return (
    <div className={className} data-map-render-state={mapState} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <div className="absolute left-3 top-3 z-10 right-20 lg:right-auto rounded-lg border border-border bg-card/95 px-3 py-2 text-xs text-foreground shadow-sm" role="status" aria-live="polite">
        {!online
          ? (ru ? 'Нет сети. Карта и предложения могут быть неполными.' : 'Offline. The map and offers may be incomplete.')
          : mapState === 'loading'
            ? (ru ? 'Загружаем карту…' : 'Loading map…')
            : mapState === 'unsupported'
              ? (ru ? 'В этом браузере недоступна графика карты (WebGL). Откройте предложения списком или попробуйте другой браузер.' : 'Map graphics (WebGL) are unavailable in this browser. View offers as a list or try another browser.')
            : mapState === 'error'
              ? (ru ? 'Не удалось загрузить фон карты. Предложения доступны в списке.' : 'The basemap could not load. Offers are available in the list.')
              : (ru ? 'Карта онлайн' : 'Online map')}
        {(mapState === 'error' || mapState === 'unsupported') && online && (
          <button type="button" className="ml-2 min-h-11 underline underline-offset-4 font-medium" onClick={() => setRetry((value) => value + 1)}>
            {ru ? 'Повторить' : 'Retry'}
          </button>
        )}
      </div>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      {showLocateButton && !minimal && mapState !== 'unsupported' && (
        <div className="absolute right-3 bottom-20 z-10 flex flex-col items-end gap-2 pointer-events-none">
          {locateError && (
            <div className="pointer-events-auto bg-card text-foreground text-xs px-3 py-1.5 rounded-none border border-border shadow-md">
              {locateError}
            </div>
          )}
          <button
            type="button"
            onClick={locate}
            disabled={locating}
            aria-label={locateLabel}
            title={locateLabel}
            className="pointer-events-auto h-12 w-12 rounded-full bg-primary text-primary-foreground shadow-lg border-2 border-background flex items-center justify-center hover:brightness-110 active:scale-95 transition disabled:opacity-70"
          >
            {locating ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Crosshair className="w-5 h-5" />
            )}
          </button>
        </div>
      )}
    </div>
  );
});


export type { MapGeoJSONFeature };
