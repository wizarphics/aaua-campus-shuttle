import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, BusFront, ChevronLeft, Clock3, MapPin, Users } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusChip } from '../../components/ui/StatusChip';
import { colors, shadow } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { useRoutes } from '../../hooks/useRoutes';
import { useShuttles } from '../../hooks/useShuttles';
import { useAppSettings } from '../../hooks/useAppSettings';
import { createMatchRequest } from '../../hooks/useMatchRequest';
import { findMatches, getMatchDiagnostics, type MatchCandidate } from '../../lib/matching';

function MatchCard({
  match,
  highlighted,
  disabled,
  onPress,
}: {
  match: MatchCandidate;
  highlighted: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const seatsLabel =
    match.availableSeats === 0 ? 'Full' : `${match.availableSeats}/${match.capacity} seats`;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      className={`mb-3 rounded-3xl border p-5 ${highlighted ? 'border-primary bg-primary' : 'border-border bg-surfaceCard'}`}
      style={shadow.card}
    >
      <View className="mb-3 flex-row items-start justify-between gap-3">
        <View className="flex-1">
          {highlighted ? <StatusChip label="Best match" tone="accent" /> : null}
          <Text
            className={`mt-2 text-[17px] font-semibold ${highlighted ? 'text-white' : 'text-textPrimary'}`}
          >
            {match.routeName}
          </Text>
          <Text className={`mt-1 text-xs ${highlighted ? 'text-white/70' : 'text-textSecondary'}`}>
            {match.plateNumber}
            {match.isNextLoop ? ' · coming around again' : ''}
          </Text>
        </View>
        <View
          className={`h-11 w-11 items-center justify-center rounded-2xl ${highlighted ? 'bg-white/15' : 'bg-primarySoft'}`}
        >
          <BusFront size={21} color={highlighted ? colors.accent : colors.primary} />
        </View>
      </View>

      <View
        className={`flex-row items-center justify-between rounded-2xl px-3.5 py-3 ${highlighted ? 'bg-white/10' : 'bg-surfaceMuted'}`}
      >
        <View className="flex-row items-center gap-2">
          <Clock3 size={16} color={highlighted ? colors.accent : colors.primary} />
          <Text className={`text-sm font-semibold ${highlighted ? 'text-white' : 'text-textPrimary'}`}>
            {Math.round(match.estimatedMinutes)} min away
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <Users size={15} color={highlighted ? '#FFFFFF' : colors.textSecondary} />
          <Text
            className={`text-xs ${
              match.availableSeats === 0
                ? 'text-danger'
                : highlighted
                  ? 'text-white/80'
                  : 'text-textSecondary'
            }`}
          >
            {seatsLabel}
          </Text>
        </View>
      </View>

      <View className="mt-3 flex-row items-center justify-end gap-1">
        <Text className={`text-xs font-semibold ${highlighted ? 'text-accent' : 'text-primary'}`}>
          Track this shuttle
        </Text>
        <ArrowRight size={14} color={highlighted ? colors.accent : colors.primary} />
      </View>
    </Pressable>
  );
}

export default function ResultsScreen() {
  const { origin, destination } = useLocalSearchParams<{ origin: string; destination: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { routes } = useRoutes();
  const { shuttles, loading } = useShuttles();
  const { avgMinutesPerStop } = useAppSettings();
  const [requesting, setRequesting] = useState(false);

  const matches = useMemo(
    () => findMatches(routes, shuttles, origin, destination, avgMinutesPerStop),
    [routes, shuttles, origin, destination, avgMinutesPerStop]
  );

  const diagnostics = useMemo(
    () => getMatchDiagnostics(routes, shuttles, origin, destination),
    [routes, shuttles, origin, destination]
  );

  const handleSelect = async (match: MatchCandidate) => {
    if (!profile) return;
    setRequesting(true);
    try {
      const requestId = await createMatchRequest({
        studentId: profile.uid,
        originStopName: origin,
        destinationStopName: destination,
        matchedShuttleId: match.shuttleId,
        estimatedMinutes: match.estimatedMinutes,
      });
      router.push({
        pathname: '/(tabs)/track',
        params: { shuttleId: match.shuttleId, requestId, origin, destination },
      });
    } finally {
      setRequesting(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerClassName="pb-12">
      <View
        style={{ paddingTop: insets.top + 14 }}
        className="flex-row items-center gap-3 px-6 pb-5"
      >
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="h-11 w-11 items-center justify-center rounded-full border border-border bg-surfaceCard"
        >
          <ChevronLeft size={20} color={colors.primary} />
        </Pressable>
        <View className="flex-1">
          <Text className="text-[11px] font-semibold uppercase tracking-widest text-primaryLight">
            Trip options
          </Text>
          <Text className="mt-0.5 text-xl font-semibold text-textPrimary">Choose a shuttle</Text>
        </View>
      </View>

      <View className="px-6">
        <View className="mb-5 rounded-2xl bg-primary p-4">
          <View className="flex-row items-center gap-3">
            <MapPin size={17} color={colors.accent} />
            <Text className="flex-1 text-sm font-medium text-white">{origin}</Text>
          </View>
          <View className="ml-2 h-5 w-px bg-white/25" />
          <View className="flex-row items-center gap-3">
            <MapPin size={17} color="#FFFFFF" />
            <Text className="flex-1 text-sm font-medium text-white">{destination}</Text>
          </View>
        </View>

        <Text className="mb-4 text-sm text-textSecondary">
          {loading
            ? 'Checking live shuttles…'
            : matches.length > 0
              ? `${matches.length} shuttle${matches.length > 1 ? 's' : ''} available`
              : 'No active shuttles on this route right now'}
        </Text>

        {!loading && matches.length === 0 ? (
          <EmptyState
            title="No shuttle found"
            message={diagnostics.hint}
          />
        ) : null}

        {!loading && matches.length === 0 && (
          <View className="mt-3 rounded-2xl border border-border bg-surfaceCard p-4">
            <Text className="text-xs text-textSecondary">
              {diagnostics.routeCount} routes · {diagnostics.shuttleCount} shuttles ·{' '}
              {diagnostics.activeShuttles.length} running
            </Text>
            {diagnostics.activeShuttles.length > 0 ? (
              <Text className="mt-1 text-xs text-textSecondary">
                Running now: {diagnostics.activeShuttles.map((s) => s.plateNumber).join(', ')}
              </Text>
            ) : null}
          </View>
        )}

        {matches.map((match, index) => (
          <MatchCard
            key={match.shuttleId}
            match={match}
            highlighted={index === 0}
            disabled={requesting}
            onPress={() => handleSelect(match)}
          />
        ))}

        {requesting ? (
          <Text className="mt-2 text-center text-xs text-textSecondary">
            Connecting you to the shuttle…
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}
