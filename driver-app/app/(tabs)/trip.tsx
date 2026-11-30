import { useEffect, useMemo, useState } from 'react';
import { MapPin, Minus, Navigation, Plus } from 'lucide-react-native';
import { Alert, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LiveMap from '../../components/LiveMap';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { StatusChip } from '../../components/ui/StatusChip';
import { colors, shadow } from '../../constants/theme';
import { useDriverAuth } from '../../hooks/useDriverAuth';
import { useShuttle } from '../../hooks/useShuttle';
import { useLocationBroadcast } from '../../hooks/useLocationBroadcast';
import { resolveStopCoordinate } from '../../lib/campusLocations';
import type { LatLng } from '../../lib/map';
import { getRoadPath } from '../../lib/routePath';

export default function TripScreen() {
  const insets = useSafeAreaInsets();
  const { profile } = useDriverAuth();
  const { shuttle, route, startTrip, endTrip, updateSeats } = useShuttle();
  const [tripId, setTripId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sheetHeight, setSheetHeight] = useState(260);
  const [roadPath, setRoadPath] = useState<LatLng[] | null>(null);

  const isOnline = profile?.status === 'online';
  const tripActive = shuttle?.tripStatus === 'in_progress';

  const { broadcasting, permissionDenied, currentLocation: liveFix } = useLocationBroadcast(
    shuttle?.id ?? null,
    Boolean(tripActive)
  );

  // Admin-pinned coordinates win; unknown stops fall back to campus-voice's
  // curated AAUA locations so the route line appears before geocoding is done.
  const resolvedStops = useMemo(
    () =>
      (route?.stops ?? []).flatMap((stop) => {
        const coordinate: LatLng | null =
          stop.lat !== null && stop.lng !== null
            ? { latitude: stop.lat, longitude: stop.lng }
            : resolveStopCoordinate(stop.name);
        return coordinate ? [{ ...stop, coordinate }] : [];
      }),
    [route],
  );

  const currentLocation = liveFix ?? shuttle?.currentLocation ?? null;
  const currentLat = currentLocation?.lat ?? null;
  const currentLng = currentLocation?.lng ?? null;
  // Keyed by primitives so a seat-count update (which creates a fresh shuttle
  // object from the RTDB snapshot) does not move the map camera.
  const shuttlePoint = useMemo<LatLng | null>(
    () =>
      currentLat !== null && currentLng !== null
        ? { latitude: currentLat, longitude: currentLng }
        : null,
    [currentLat, currentLng],
  );

  const routeWaypoints = useMemo(
    () => resolvedStops.map((s) => s.coordinate),
    [resolvedStops],
  );

  const stopMarkers = useMemo(
    () =>
      resolvedStops.map((s) => ({
        id: `${s.order}-${s.name}`,
        name: s.name,
        coordinate: s.coordinate,
      })),
    [resolvedStops],
  );

  useEffect(() => {
    let cancelled = false;
    if (routeWaypoints.length < 2) {
      setRoadPath(null);
      return;
    }
    getRoadPath(routeWaypoints).then((path) => {
      if (!cancelled) setRoadPath(path);
    });
    return () => {
      cancelled = true;
    };
  }, [routeWaypoints]);

  const firstStopName = resolvedStops[0]?.name ?? 'Campus';
  const lastStopName = resolvedStops[resolvedStops.length - 1]?.name ?? 'Campus';

  const handleStart = async () => {
    if (!isOnline) {
      Alert.alert('Go online first', 'Switch on Online in the Dashboard tab before starting a trip.');
      return;
    }
    setSubmitting(true);
    try {
      const newTripId = await startTrip();
      setTripId(newTripId ?? null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnd = async () => {
    setSubmitting(true);
    try {
      await endTrip(tripId);
      setTripId(null);
    } finally {
      setSubmitting(false);
    }
  };

  const adjustSeats = (delta: number) => {
    if (!shuttle) return;
    updateSeats(shuttle.availableSeats + delta);
  };

  if (!shuttle) {
    return (
      <View className="flex-1 bg-surface pb-32">
        <ScreenHeader eyebrow="Trip control" title="Live trip" subtitle="Start here once a shuttle is assigned" />
        <View className="px-6">
          <EmptyState
            icon={<Navigation size={26} color={colors.textSecondary} />}
            title="No shuttle assigned"
            message="Trip controls become available once transport administration assigns you a shuttle."
          />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <LiveMap
        mode={tripActive ? 'active' : 'preview'}
        currentCoordinate={shuttlePoint}
        routeWaypoints={routeWaypoints}
        routePath={roadPath ?? undefined}
        stopMarkers={stopMarkers}
        plateNumber={shuttle.plateNumber}
        routeName={route?.name}
        sheetInset={sheetHeight}
      />

      <View
        style={[{ top: insets.top + 14 }, shadow.floating]}
        className="absolute left-4 right-4 flex-row items-center gap-3 rounded-2xl bg-surfaceCard p-3"
      >
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-primarySoft">
          <Navigation size={18} color={colors.primary} fill={colors.primary} />
        </View>
        <View className="flex-1">
          <Text className="text-[10px] font-semibold uppercase tracking-widest text-primaryLight">
            Trip control
          </Text>
          <Text numberOfLines={1} className="mt-0.5 text-sm font-semibold text-textPrimary">
            {route?.name ?? 'Your route'}
          </Text>
          <Text className="text-[11px] text-textSecondary">{shuttle.plateNumber}</Text>
        </View>
        <StatusChip
          label={tripActive ? 'Trip active' : 'Not started'}
          tone={tripActive ? 'success' : 'neutral'}
        />
      </View>

      {tripActive ? (
        <View
          style={[{ top: insets.top + 92 }, shadow.floating]}
          className="absolute left-4 right-4 flex-row items-center gap-2 rounded-full bg-surfaceCard px-3.5 py-2"
        >
          <View
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: broadcasting ? colors.success : colors.warning }}
          />
          <Text numberOfLines={1} className="flex-1 text-[11px] text-textSecondary">
            {permissionDenied
              ? 'Location permission needed to broadcast your position'
              : broadcasting
                ? 'Broadcasting your live location to students'
                : 'Connecting…'}
          </Text>
        </View>
      ) : null}

      <View
        onLayout={(event) => {
          const nextHeight = Math.round(event.nativeEvent.layout.height);
          setSheetHeight((current) => (Math.abs(current - nextHeight) > 4 ? nextHeight : current));
        }}
        style={[
          { paddingBottom: Math.max(insets.bottom, 12) + 76 },
          shadow.floating,
        ]}
        className="absolute bottom-0 left-0 right-0 rounded-t-3xl bg-surfaceCard px-6 pt-4"
      >
        <View className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />

        <View className="flex-row items-center gap-2">
          <MapPin size={15} color={colors.primary} />
          <Text numberOfLines={1} className="flex-1 text-sm font-semibold text-textPrimary">
            {firstStopName} → {lastStopName}
          </Text>
        </View>

        {resolvedStops.length < 2 ? (
          <Text style={{ color: colors.warning }} className="mt-1.5 text-[10px]">
            Pin at least two stops in the admin dashboard to draw the full route.
          </Text>
        ) : null}

        <View className="mt-4 flex-row items-center justify-between gap-3 border-t border-border pt-4">
          <View className="flex-1">
            <Text className="text-[10px] font-semibold uppercase tracking-widest text-primaryLight">
              Seats remaining
            </Text>
            <Text className="mt-1 text-3xl font-semibold text-textPrimary">
              {shuttle.availableSeats}
              <Text className="text-lg font-medium text-textSecondary">/{shuttle.capacity}</Text>
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => adjustSeats(-1)}
              disabled={!tripActive}
              accessibilityRole="button"
              accessibilityLabel="Remove one available seat"
              className="h-11 w-11 items-center justify-center rounded-2xl border border-borderStrong bg-surfaceCard disabled:opacity-40"
            >
              <Minus color={colors.textPrimary} size={18} />
            </Pressable>
            <Pressable
              onPress={() => adjustSeats(1)}
              disabled={!tripActive}
              accessibilityRole="button"
              accessibilityLabel="Add one available seat"
              className="h-11 w-11 items-center justify-center rounded-2xl border border-borderStrong bg-surfaceCard disabled:opacity-40"
            >
              <Plus color={colors.textPrimary} size={18} />
            </Pressable>
          </View>
        </View>

        <Text className="mt-2 text-[11px] text-textSecondary">
          {tripActive
            ? 'Update seats as students board or alight.'
            : 'Seat controls unlock when your trip is active.'}
        </Text>

        <View className="mt-3">
          {tripActive ? (
            <Button label="End trip" variant="danger" onPress={handleEnd} loading={submitting} />
          ) : (
            <Button label="Start trip" onPress={handleStart} loading={submitting} />
          )}
        </View>
      </View>
    </View>
  );
}
