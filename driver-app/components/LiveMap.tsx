import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigation } from 'lucide-react-native';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { colors, shadow } from '../constants/theme';
import { AAUA_CAMPUS_BOUNDS, regionForPoints, type LatLng } from '../lib/map';

type StopMarker = {
  id: string;
  name: string;
  coordinate: LatLng;
};

type Props = {
  currentCoordinate?: LatLng | null;
  routeWaypoints?: LatLng[];
  /** Optional high-resolution road path; falls back to routeWaypoints. */
  routePath?: LatLng[];
  stopMarkers?: StopMarker[];
  mode?: 'preview' | 'active';
  plateNumber?: string;
  routeName?: string;
  /** Height of the overlay sheet so camera padding and controls sit above it. */
  sheetInset?: number;
  style?: StyleProp<ViewStyle>;
};

const EMPTY_WAYPOINTS: LatLng[] = [];
const EMPTY_STOPS: StopMarker[] = [];

function getBearing(from: LatLng, to: LatLng): number {
  const lat1 = (from.latitude * Math.PI) / 180;
  const lat2 = (to.latitude * Math.PI) / 180;
  const lon1 = (from.longitude * Math.PI) / 180;
  const lon2 = (to.longitude * Math.PI) / 180;

  const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
  const bearing = (Math.atan2(y, x) * 180) / Math.PI;
  return (bearing + 360) % 360;
}

/**
 * Native Google Maps view — same approach as campus-voice-app. Uses satellite
 * imagery, labelled campus stops, a glowing route line, heading-aware tracking
 * and a recenter control. Expo Go ships react-native-maps, so no custom native
 * module is needed for development.
 */
export default function LiveMap({
  currentCoordinate,
  routeWaypoints,
  routePath,
  stopMarkers,
  mode = 'preview',
  plateNumber,
  routeName,
  sheetInset = 200,
  style,
}: Props) {
  const mapRef = useRef<MapView | null>(null);
  const prevCoordRef = useRef<LatLng | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [isUserTracking, setIsUserTracking] = useState(true);
  const [currentHeading, setCurrentHeading] = useState(0);

  const waypoints = routeWaypoints ?? EMPTY_WAYPOINTS;
  const stops = stopMarkers ?? EMPTY_STOPS;
  const routeLine = routePath && routePath.length >= 2 ? routePath : waypoints;
  const currentLat = currentCoordinate?.latitude ?? null;
  const currentLng = currentCoordinate?.longitude ?? null;

  const routeSignature = useMemo(
    () => waypoints.map((point) => `${point.latitude},${point.longitude}`).join('|'),
    [waypoints],
  );

  // Bolt/Uber-style preview: frame the shuttle and its nearest stops instead of
  // squeezing the entire campus route into the visible map area.
  const focusPoints = useMemo(() => {
    if (currentLat === null || currentLng === null || waypoints.length <= 6) return waypoints;
    const anchor = { latitude: currentLat, longitude: currentLng };
    return waypoints
      .map((point) => ({
        point,
        distance:
          (point.latitude - anchor.latitude) ** 2 + (point.longitude - anchor.longitude) ** 2,
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 6)
      .map((item) => item.point);
  }, [waypoints, currentLat, currentLng]);

  const allPoints = useMemo(() => {
    const points: LatLng[] = [];
    if (currentLat !== null && currentLng !== null) {
      points.push({ latitude: currentLat, longitude: currentLng });
    }
    waypoints.forEach((point) => points.push(point));
    stops.forEach((stop) => points.push(stop.coordinate));
    return points;
  }, [currentLat, currentLng, waypoints, stops]);

  const region = useMemo(() => regionForPoints(allPoints), [allPoints]);

  useEffect(() => {
    if (currentLat === null || currentLng === null) {
      prevCoordRef.current = null;
      return;
    }

    const next: LatLng = { latitude: currentLat, longitude: currentLng };
    if (prevCoordRef.current) {
      const prev = prevCoordRef.current;
      const distance = Math.hypot(next.latitude - prev.latitude, next.longitude - prev.longitude);
      if (distance > 0.000005) setCurrentHeading(getBearing(prev, next));
    }
    prevCoordRef.current = next;
  }, [currentLat, currentLng]);

  // Only lock the camera to campus when every visible point is actually there.
  const withinCampus = useMemo(
    () =>
      allPoints.length > 0 &&
      allPoints.every(
        (point) =>
          point.latitude >= AAUA_CAMPUS_BOUNDS.south &&
          point.latitude <= AAUA_CAMPUS_BOUNDS.north &&
          point.longitude >= AAUA_CAMPUS_BOUNDS.west &&
          point.longitude <= AAUA_CAMPUS_BOUNDS.east,
      ),
    [allPoints],
  );

  useEffect(() => {
    if (!isMapReady || Platform.OS !== 'android' || !withinCampus || !mapRef.current) return;
    mapRef.current.setMapBoundaries(
      {
        latitude: AAUA_CAMPUS_BOUNDS.north,
        longitude: AAUA_CAMPUS_BOUNDS.east,
      },
      {
        latitude: AAUA_CAMPUS_BOUNDS.south,
        longitude: AAUA_CAMPUS_BOUNDS.west,
      },
    );
  }, [isMapReady, withinCampus]);

  const fitRouteInView = useCallback(
    (animated: boolean) => {
      const map = mapRef.current;
      if (!map || focusPoints.length < 2) return;
      // Keep the nearby route centred in the visible map area above the sheet.
      map.fitToCoordinates(focusPoints, {
        edgePadding: { top: 90, right: 40, bottom: sheetInset + 20, left: 40 },
        animated,
      });
    },
    [focusPoints, sheetInset],
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;

    const point: LatLng | null =
      currentLat !== null && currentLng !== null
        ? { latitude: currentLat, longitude: currentLng }
        : null;

    if (mode === 'active' && point) {
      if (isUserTracking) {
        map.animateCamera(
          {
            center: point,
            heading: currentHeading,
            pitch: 45,
            zoom: 19,
          },
          { duration: 150 },
        );
      }
      return;
    }

    if (mode === 'preview' && !isUserTracking) return;

    if (waypoints.length >= 2) {
      fitRouteInView(true);
      return;
    }

    if (point) {
      map.animateCamera(
        {
          center: point,
          heading: 0,
          pitch: 0,
          zoom: 17,
        },
        { duration: 300 },
      );
    }
  }, [
    currentLat,
    currentLng,
    mode,
    routeSignature,
    currentHeading,
    isUserTracking,
    isMapReady,
    fitRouteInView,
  ]);

  const recenter = () => {
    setIsUserTracking(true);
    const map = mapRef.current;
    if (!map) return;

    if (mode === 'active' && currentCoordinate) {
      map.animateCamera(
        {
          center: {
            latitude: currentCoordinate.latitude,
            longitude: currentCoordinate.longitude,
          },
          heading: currentHeading,
          pitch: 45,
          zoom: 19,
        },
        { duration: 250 },
      );
      return;
    }

    if (waypoints.length >= 2) {
      fitRouteInView(true);
      return;
    }

    if (currentCoordinate) {
      map.animateCamera(
        {
          center: {
            latitude: currentCoordinate.latitude,
            longitude: currentCoordinate.longitude,
          },
          heading: 0,
          pitch: 0,
          zoom: 17,
        },
        { duration: 250 },
      );
    }
  };

  return (
    <View style={[styles.root, style]} pointerEvents="box-none">
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={region}
        mapType="satellite"
        minZoomLevel={12}
        maxZoomLevel={20}
        scrollEnabled
        zoomEnabled
        rotateEnabled
        pitchEnabled
        showsCompass={false}
        showsScale={false}
        showsTraffic={false}
        showsUserLocation={false}
        showsBuildings
        showsIndoors
        toolbarEnabled={Platform.OS === 'android'}
        onMapReady={() => setIsMapReady(true)}
        onRegionChangeComplete={(_, details) => {
          if (details?.isGesture) setIsUserTracking(false);
        }}
      >
        {stops.map((stop) => (
          <Marker
            key={stop.id}
            coordinate={stop.coordinate}
            anchor={{ x: 0.5, y: 1 }}
            title={stop.name}
            tracksViewChanges={false}
          >
            <View style={styles.locationMarker}>
              <View style={styles.locationLabel}>
                <Text numberOfLines={1} style={styles.locationLabelText}>
                  {stop.name}
                </Text>
              </View>
              <View style={styles.locationPointer} />
            </View>
          </Marker>
        ))}

        {routeLine.length >= 2 ? (
          <>
            <Polyline
              coordinates={routeLine}
              strokeWidth={14}
              strokeColor={colors.primarySoft}
              lineCap="round"
              lineJoin="round"
            />
            <Polyline
              coordinates={routeLine}
              strokeWidth={7}
              strokeColor={colors.primaryLight}
              lineCap="round"
              lineJoin="round"
            />
          </>
        ) : null}

        {currentCoordinate ? (
          <Marker
            coordinate={currentCoordinate}
            anchor={{ x: 0.5, y: 0.5 }}
            title={plateNumber ?? 'Your shuttle'}
            description={routeName}
          >
            <View style={[styles.vehicleMarker, { transform: [{ rotate: `${currentHeading}deg` }] }]}>
              <Navigation
                size={17}
                color={colors.accent}
                fill={colors.accent}
                style={{ transform: [{ rotate: '-45deg' }] }}
              />
            </View>
          </Marker>
        ) : null}
      </MapView>

      <View pointerEvents="none" style={styles.mapOverlayTop} />
      <View
        pointerEvents="none"
        style={[styles.mapOverlayBottom, mode === 'active' && styles.mapOverlayBottomActive]}
      />

      {!isUserTracking ? (
        <Pressable
          onPress={recenter}
          style={[styles.recenterButton, { bottom: sheetInset + 14 }, shadow.floating]}
        >
          <Navigation
            size={13}
            color={colors.primaryLight}
            fill={colors.primaryLight}
            style={styles.recenterIcon}
          />
          <Text style={styles.recenterText}>Recenter</Text>
        </Pressable>
      ) : null}

      <View pointerEvents="none" style={[styles.googleBadge, { bottom: sheetInset + 12 }]}>
        <Text style={styles.googleBadgeText}>Google Maps</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.primaryDark,
  },
  mapOverlayTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 90,
    backgroundColor: 'rgba(8, 46, 35, 0.12)',
  },
  mapOverlayBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 120,
    backgroundColor: 'rgba(8, 46, 35, 0.08)',
  },
  mapOverlayBottomActive: {
    height: 170,
    backgroundColor: 'rgba(8, 46, 35, 0.14)',
  },
  locationMarker: {
    alignItems: 'center',
  },
  locationLabel: {
    maxWidth: 180,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    paddingHorizontal: 5,
    paddingVertical: 2,
    backgroundColor: colors.primaryDark,
  },
  locationLabelText: {
    color: '#F8FAFC',
    fontSize: 9,
    fontWeight: '700',
  },
  locationPointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.primaryLight,
  },
  vehicleMarker: {
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.surfaceCard,
    ...shadow.card,
  },
  googleBadge: {
    position: 'absolute',
    right: 12,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgba(8, 46, 35, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(207, 202, 188, 0.5)',
  },
  googleBadgeText: {
    color: '#E2E0D5',
    fontSize: 11,
  },
  recenterButton: {
    position: 'absolute',
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  recenterIcon: {
    transform: [{ rotate: '45deg' }],
  },
  recenterText: {
    color: colors.primaryLight,
    fontSize: 12,
    fontWeight: '600',
  },
});
