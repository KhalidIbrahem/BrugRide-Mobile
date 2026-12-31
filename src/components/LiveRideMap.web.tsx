import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Colors } from '../constants/theme';
import type { LiveRideMapProps } from './LiveRideMap';

const BRUGES_CENTER: [number, number] = [51.2093, 3.2247];

let stylesInjected = false;
function ensureMapMarkerStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'brugride-map-styles';
  style.textContent = `
    .leaflet-marker-icon { transition: transform 0.65s linear; }
    .br-pin { width: 18px; height: 18px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 2px 10px rgba(0,0,0,.55); }
    .br-pin-pickup { background: #f59e0b; }
    .br-pin-dropoff { background: #ef4444; }
    .br-taxi-wrap { position: relative; width: 42px; height: 42px; display: flex; align-items: center; justify-content: center; }
    .br-taxi-ring { position: absolute; inset: 0; border-radius: 50%; background: rgba(245,158,11,0.32); animation: br-pulse 1.8s ease-out infinite; }
    .br-taxi-core { position: relative; width: 32px; height: 32px; border-radius: 50%; background: #f59e0b; color: #090a0d; border: 3px solid #fff; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 15px; box-shadow: 0 4px 14px rgba(0,0,0,.6); transition: transform 0.45s ease; }
    .br-nearby { width: 22px; height: 22px; border-radius: 50%; background: #18181b; color: #f59e0b; border: 2px solid #f59e0b; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 900; box-shadow: 0 2px 8px rgba(0,0,0,.5); }
    @keyframes br-pulse { 0% { transform: scale(0.75); opacity: 0.9; } 100% { transform: scale(1.65); opacity: 0; } }
  `;
  document.head.appendChild(style);
}

const hasPoint = (p?: { latitude: number; longitude: number } | null): p is { latitude: number; longitude: number } =>
  !!p && Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && (p.latitude !== 0 || p.longitude !== 0);

/**
 * Interactive Uber-style live map powered by self-hosted Leaflet + CartoDB tiles.
 * Supports animated driver movement, heading rotation, two-layer road polylines, live ETA pill,
 * nearby online taxis, and one-tap recenter. Zero external script CDNs.
 */
export default function LiveRideMap({
  pickup,
  dropoff,
  driverLocation,
  nearbyDrivers,
  tripRoute,
  activeRoute,
  etaLabel,
  isLive,
  height = 280,
  fill = false,
}: LiveRideMapProps) {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const c = isDark ? Colors.dark : Colors.light;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const pickupMarkerRef = useRef<L.Marker | null>(null);
  const dropoffMarkerRef = useRef<L.Marker | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);
  const nearbyLayerRef = useRef<L.LayerGroup | null>(null);
  const tripLineRef = useRef<L.Polyline | null>(null);
  const activeLineRef = useRef<L.Polyline | null>(null);
  const fittedKeyRef = useRef<string>('');
  const [userPanned, setUserPanned] = useState(false);

  // Initialize Leaflet map once
  useEffect(() => {
    ensureMapMarkerStyles();
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      zoomControl: false,
      attributionControl: false,
      preferCanvas: true,
    }).setView(BRUGES_CENTER, 13);

    map.on('dragstart', () => setUserPanned(true));
    mapRef.current = map;
    nearbyLayerRef.current = L.layerGroup().addTo(map);

    const resizeTimer = setTimeout(() => map.invalidateSize(), 120);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => map.invalidateSize());
      ro.observe(el);
    }
    return () => {
      clearTimeout(resizeTimer);
      ro?.disconnect();
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      pickupMarkerRef.current = null;
      dropoffMarkerRef.current = null;
      driverMarkerRef.current = null;
      nearbyLayerRef.current = null;
      tripLineRef.current = null;
      activeLineRef.current = null;
    };
  }, []);

  // Swap CartoDB Dark / Voyager tiles with theme
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) map.removeLayer(tileRef.current);
    const tileUrl = isDark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
    tileRef.current = L.tileLayer(tileUrl, { subdomains: 'abcd', maxZoom: 19 }).addTo(map);
  }, [isDark]);

  // Sync markers, routes, and camera bounds
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const points: [number, number][] = [];

    // Pickup pin
    if (hasPoint(pickup)) {
      const ll: [number, number] = [pickup.latitude, pickup.longitude];
      points.push(ll);
      const icon = L.divIcon({
        className: '',
        html: '<div class="br-pin br-pin-pickup"></div>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      if (!pickupMarkerRef.current) {
        pickupMarkerRef.current = L.marker(ll, { icon, zIndexOffset: 200 }).addTo(map);
      } else {
        pickupMarkerRef.current.setLatLng(ll);
      }
    } else if (pickupMarkerRef.current) {
      map.removeLayer(pickupMarkerRef.current);
      pickupMarkerRef.current = null;
    }

    // Dropoff pin
    if (hasPoint(dropoff)) {
      const ll: [number, number] = [dropoff.latitude, dropoff.longitude];
      points.push(ll);
      const icon = L.divIcon({
        className: '',
        html: '<div class="br-pin br-pin-dropoff"></div>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      if (!dropoffMarkerRef.current) {
        dropoffMarkerRef.current = L.marker(ll, { icon, zIndexOffset: 200 }).addTo(map);
      } else {
        dropoffMarkerRef.current.setLatLng(ll);
      }
    } else if (dropoffMarkerRef.current) {
      map.removeLayer(dropoffMarkerRef.current);
      dropoffMarkerRef.current = null;
    }

    // Animated live taxi marker
    if (hasPoint(driverLocation)) {
      const ll: [number, number] = [driverLocation.latitude, driverLocation.longitude];
      points.push(ll);
      const heading = typeof driverLocation.heading === 'number' && Number.isFinite(driverLocation.heading)
        ? Math.round(driverLocation.heading)
        : 0;
      const taxiIcon = L.divIcon({
        className: '',
        html: `<div class="br-taxi-wrap"><div class="br-taxi-ring"></div><div class="br-taxi-core" style="transform:rotate(${heading}deg)">▲</div></div>`,
        iconSize: [42, 42],
        iconAnchor: [21, 21],
      });
      if (!driverMarkerRef.current) {
        driverMarkerRef.current = L.marker(ll, { icon: taxiIcon, zIndexOffset: 600 }).addTo(map);
      } else {
        driverMarkerRef.current.setLatLng(ll);
        driverMarkerRef.current.setIcon(taxiIcon);
      }
    } else if (driverMarkerRef.current) {
      map.removeLayer(driverMarkerRef.current);
      driverMarkerRef.current = null;
    }

    // Nearby free online taxis (HomeScreen)
    if (nearbyLayerRef.current) {
      nearbyLayerRef.current.clearLayers();
      for (const nd of nearbyDrivers ?? []) {
        if (!hasPoint(nd)) continue;
        const deg = typeof nd.heading === 'number' && Number.isFinite(nd.heading) ? nd.heading : 0;
        const icon = L.divIcon({
          className: '',
          html: `<div class="br-nearby" style="transform:rotate(${deg}deg)">▲</div>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });
        L.marker([nd.latitude, nd.longitude], { icon, zIndexOffset: 100 }).addTo(nearbyLayerRef.current);
      }
    }

    // Trip route polyline (pickup -> dropoff)
    if (tripLineRef.current) {
      map.removeLayer(tripLineRef.current);
      tripLineRef.current = null;
    }
    if (tripRoute && tripRoute.length >= 2) {
      tripLineRef.current = L.polyline(tripRoute, {
        color: activeRoute?.length ? (isDark ? '#71717a' : '#9ca3af') : '#f59e0b',
        weight: activeRoute?.length ? 4 : 5,
        opacity: activeRoute?.length ? 0.7 : 0.92,
        dashArray: activeRoute?.length ? '6 8' : undefined,
      }).addTo(map);
    }

    // Active driver leg polyline (driver -> pickup or driver -> dropoff)
    if (activeLineRef.current) {
      map.removeLayer(activeLineRef.current);
      activeLineRef.current = null;
    }
    if (activeRoute && activeRoute.length >= 2) {
      activeLineRef.current = L.polyline(activeRoute, {
        color: '#f59e0b',
        weight: 5,
        opacity: 0.96,
      }).addTo(map);
    }

    // Auto-fit when key points first arrive or route endpoints change (unless user dragged)
    const fitKey = [
      hasPoint(pickup) ? `${pickup.latitude.toFixed(3)},${pickup.longitude.toFixed(3)}` : '',
      hasPoint(dropoff) ? `${dropoff.latitude.toFixed(3)},${dropoff.longitude.toFixed(3)}` : '',
      hasPoint(driverLocation) ? 'd' : '',
    ].join('|');

    if (!userPanned && points.length > 0 && (fittedKeyRef.current !== fitKey || (hasPoint(driverLocation) && points.length === 1))) {
      fittedKeyRef.current = fitKey;
      const boundsPts = [...points];
      if (activeRoute && activeRoute.length >= 2) {
        boundsPts.push(activeRoute[0], activeRoute[Math.floor(activeRoute.length / 2)], activeRoute[activeRoute.length - 1]);
      } else if (tripRoute && tripRoute.length >= 2) {
        boundsPts.push(tripRoute[0], tripRoute[Math.floor(tripRoute.length / 2)], tripRoute[tripRoute.length - 1]);
      }
      if (boundsPts.length === 1) {
        map.setView(boundsPts[0], 15, { animate: true });
      } else {
        map.fitBounds(L.latLngBounds(boundsPts), { padding: [46, 46], maxZoom: 16, animate: true });
      }
    }
  }, [pickup, dropoff, driverLocation, nearbyDrivers, tripRoute, activeRoute, isDark, userPanned]);

  const handleRecenter = () => {
    setUserPanned(false);
    fittedKeyRef.current = '';
    const map = mapRef.current;
    if (!map) return;
    const pts: [number, number][] = [];
    if (hasPoint(pickup)) pts.push([pickup.latitude, pickup.longitude]);
    if (hasPoint(dropoff)) pts.push([dropoff.latitude, dropoff.longitude]);
    if (hasPoint(driverLocation)) pts.push([driverLocation.latitude, driverLocation.longitude]);
    if (!pts.length) {
      map.setView(BRUGES_CENTER, 13, { animate: true });
    } else if (pts.length === 1) {
      map.setView(pts[0], 15, { animate: true });
    } else {
      map.fitBounds(L.latLngBounds(pts), { padding: [46, 46], maxZoom: 16, animate: true });
    }
  };

  return (
    <View
      style={[
        styles.wrap,
        fill
          ? { flex: 1, minHeight: 180, borderRadius: 0, borderWidth: 0 }
          : { height, borderColor: c.border },
      ]}
    >
      <div ref={containerRef} style={{ width: '100%', height: '100%', zIndex: 1 }} />

      {!!etaLabel && (
        <View style={styles.etaPill}>
          {isLive && <View style={styles.liveDot} />}
          <Text style={styles.etaText} numberOfLines={1}>{etaLabel}</Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.recenterBtn}
        onPress={handleRecenter}
        accessibilityLabel="Recenter map"
        activeOpacity={0.8}
      >
        <Ionicons name="locate" size={18} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
    backgroundColor: '#090a0d',
  },
  etaPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 60,
    alignSelf: 'flex-start',
    zIndex: 500,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(9, 10, 13, 0.9)',
    borderColor: Colors.amber,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22c55e',
  },
  etaText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
    flexShrink: 1,
  },
  recenterBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 500,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(9, 10, 13, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
