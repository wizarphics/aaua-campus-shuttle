import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Clock3, MapPin, Navigation, Users } from 'lucide-react-native';
import { useEffect, useMemo, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Marker, Polyline } from 'react-native-maps';
import LiveMap from '../../components/LiveMap';
import { StatusChip } from '../../components/ui/StatusChip';
import { colors, shadow } from '../../constants/theme';
import { useShuttles } from '../../hooks/useShuttles';
import { useRoutes } from '../../hooks/useRoutes';
import { findNearestStopIndex, findStopIndex, normaliseStopName } from '../../lib/matching';
import { regionForPoints } from '../../lib/map';
import { markMatchRequestArrived } from '../../hooks/useMatchRequest';

export default function TrackScreen() {
  const { shuttleId, requestId, origin, destination } = useLocalSearchParams<{
    shuttleId: string;
    requestId?: string;
    origin?: string;
    destination?: string;
  }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { shuttles, loading } = useShuttles();
  const { routes } = useRoutes();
  const arrivalLoggedRef = useRef(false);

  const shuttle = shuttles.find((s) => s.id === shuttleId);
  const route = routes.find((r) => r.id === shuttle?.assignedRouteId);

  const pinnedStops = useMemo(
    () => (route?.stops ?? []).filter((s) => s.lat !== null && s.lng !== null),
    [route]
  );

  const originStop = route ? route.stops[findStopIndex(route.stops, origin ?? '')] : undefined;
  const destinationStop = route
    ? route.stops[findStopIndex(route.stops, destination ?? '')]
    : undefined;

  const currentLocation = shuttle?.currentLocation ?? null;
  const shuttlePoint = currentLocation
    ? { latitude: currentLocation.lat, longitude: currentLocation.lng }
    : null;
  const originPoint =
    originStop?.lat != null && originStop.lng != null
      ? { latitude: originStop.lat, longitude: originStop.lng }
      : null;
  const destinationPoint =
    destinationStop?.lat != null && destinationStop.lng != null
      ? { latitude: destinationStop.lat, longitude: destinationStop.lng }
      : null;

  const region = useMemo(
    () => regionForPoints([shuttlePoint, originPoint, destinationPoint]),
    [shuttlePoint?.latitude, shuttlePoint?.longitude, originPoint?.latitude, destinationPoint?.latitude]
  );

  const nearestStopName = useMemo(() => {
    if (!currentLocation || !route) return null;
    const index = findNearestStopIndex(route.stops, currentLocation.lat, currentLocation.lng);
    return index !== null ? route.stops[index].name : null;
  }, [currentLocation?.lat, currentLocation?.lng, route]);

  const tripProgress = useMemo(() => {
    if (!route || !currentLocation) return 0;
    const originIndex = findStopIndex(route.stops, origin ?? '');
    const destinationIndex = findStopIndex(route.stops, destination ?? '');
    const nearestIndex = findNearestStopIndex(route.stops, currentLocation.lat, currentLocation.lng);
    if (originIndex < 0 || destinationIndex <= originIndex || nearestIndex === null) return 0;
    return Math.max(0, Math.min(1, (nearestIndex - originIndex) / (destinationIndex - originIndex)));
  }, [route, currentLocation?.lat, currentLocation?.lng, origin, destination]);

  // Arrival detection for the Objective 3 wait-time metric: once the shuttle's
  // nearest stop matches the student's origin, log it once.
  useEffect(() => {
    if (!requestId || arrivalLoggedRef.current) return;
    if (
      nearestStopName &&
      origin &&
      normaliseStopName(nearestStopName) === normaliseStopName(origin)
    ) {
      arrivalLoggedRef.current = true;
      markMatchRequestArrived(requestId);
    }
  }, [nearestStopName, origin, requestId]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface px-6">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-primarySoft">
          <Navigation size={22} color={colors.primary} />
        </View>
        <Text className="mt-4 text-sm text-textSecondary">Locating your shuttle…</Text>
      </View>
    );
  }

  if (!shuttle) {
    return (
      <View className="flex-1 items-center justify-center bg-surface px-6">
        <Text className="text-base font-semibold text-textPrimary">Shuttle unavailable</Text>
        <Text className="mt-2 text-center text-sm text-textSecondary">
          This shuttle is no longer available.
        </Text>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          className="mt-5 rounded-2xl bg-primary px-5 py-3"
        >
          <Text className="text-sm font-semibold text-white">Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <LiveMap region={region}>
        {pinnedStops.length > 1 && (
          <Polyline
            coordinates={pinnedStops.map((s) => ({
              latitude: s.lat as number,
              longitude: s.lng as number,
            }))}
            strokeColor={colors.primary}
            strokeWidth={4}
          />
        )}

        {shuttlePoint && destinationPoint && (
          <Polyline
            coordinates={[shuttlePoint, destinationPoint]}
            strokeColor={colors.accent}
            strokeWidth={5}
            lineDashPattern={[8, 6]}
          />
        )}

        {originPoint && (
          <Marker
            coordinate={originPoint}
            title="Pick-up"
            description={originStop?.name}
            pinColor={colors.warning}
          />
        )}

        {destinationPoint && (
          <Marker
            coordinate={destinationPoint}
            title="Your destination"
            description={destinationStop?.name}
            pinColor={colors.danger}
          />
        )}

        {shuttlePoint && (
          <Marker
            coordinate={shuttlePoint}
            title={shuttle.plateNumber}
            description={route?.name}
            pinColor={colors.primary}
          />
        )}
      </LiveMap>

      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={[{ top: insets.top + 14 }, shadow.floating]}
        className="absolute left-5 h-11 w-11 items-center justify-center rounded-full bg-surfaceCard"
      >
        <ChevronLeft size={21} color={colors.primary} />
      </Pressable>

      <View
        style={[{ paddingBottom: Math.max(insets.bottom, 18) }, shadow.floating]}
        className="absolute bottom-0 left-0 right-0 rounded-t-3xl bg-surfaceCard px-6 pt-5"
      >
        <View className="mx-auto mb-4 h-1 w-10 rounded-full bg-border" />

        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <Text className="text-[11px] font-semibold uppercase tracking-widest text-primaryLight">
              Your shuttle
            </Text>
            <Text className="mt-1 text-xl font-semibold text-textPrimary">
              {route?.name ?? 'Campus route'}
            </Text>
            <Text className="mt-0.5 text-sm text-textSecondary">{shuttle.plateNumber}</Text>
          </View>
          <StatusChip
            label={shuttle.tripStatus === 'in_progress' ? 'On the move' : 'Trip ended'}
            tone={shuttle.tripStatus === 'in_progress' ? 'success' : 'neutral'}
          />
        </View>

        <View className="mt-4 flex-row items-center gap-2">
          <MapPin size={15} color={colors.primary} />
          <Text className="flex-1 text-sm text-textPrimary">
            {origin ?? 'Pick-up'} → {destination ?? 'Destination'}
          </Text>
        </View>

        <View className="mt-4 h-1.5 overflow-hidden rounded-full bg-surfaceMuted">
          <View
            className="h-full rounded-full bg-primaryLight"
            style={{ width: `${Math.round(tripProgress * 100)}%` }}
          />
        </View>
        <View className="mt-1.5 flex-row justify-between">
          <Text className="text-[10px] text-textSecondary">Pick-up</Text>
          <Text className="text-[10px] text-textSecondary">Drop-off</Text>
        </View>

        <View className="mt-4 flex-row items-center justify-between border-t border-border pt-4">
          <View className="flex-row items-center gap-2">
            <Users size={16} color={colors.primary} />
            <View>
              <Text className="text-[10px] text-textSecondary">Seats left</Text>
              <Text className="text-sm font-semibold text-textPrimary">
                {shuttle.availableSeats}/{shuttle.capacity}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center gap-2">
            <Clock3 size={16} color={colors.primary} />
            <View>
              <Text className="text-[10px] text-textSecondary">Nearest stop</Text>
              <Text className="max-w-[150px] text-sm font-semibold text-textPrimary" numberOfLines={1}>
                {nearestStopName ?? '—'}
              </Text>
            </View>
          </View>
        </View>

        {!currentLocation ? (
          <Text className="mt-3 text-xs text-textSecondary">
            Waiting for the driver's live location…
          </Text>
        ) : null}
      </View>
    </View>
  );
}
