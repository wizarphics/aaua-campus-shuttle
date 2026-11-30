import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { BusFront, CalendarClock, Users } from 'lucide-react-native';
import { ActivityIndicator, Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { colors, shadow } from '../../constants/theme';
import { EmptyState } from '../../components/ui/EmptyState';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { StatusChip } from '../../components/ui/StatusChip';
import { useDriverAuth } from '../../hooks/useDriverAuth';
import { useDriverSchedule } from '../../hooks/useDriverSchedule';
import { useShuttle } from '../../hooks/useShuttle';

export default function DriverDashboardScreen() {
  const router = useRouter();
  const { profile } = useDriverAuth();
  const { shuttle, route, loading, setOnline } = useShuttle();
  const { schedules, loading: scheduleLoading } = useDriverSchedule();

  const [optimisticOnline, setOptimisticOnline] = useState<boolean | null>(null);

  // Immediate reactive state: optimistic state takes precedence until profile synchronizes
  const isOnline = optimisticOnline !== null ? optimisticOnline : profile?.status === 'online';

  useEffect(() => {
    // When profile from Firebase changes, clear optimistic override
    setOptimisticOnline(null);
  }, [profile?.status]);

  const handleToggleOnline = async (targetValue: boolean) => {
    setOptimisticOnline(targetValue);
    try {
      await setOnline(targetValue);
    } catch (err: any) {
      setOptimisticOnline(null);
      Alert.alert(
        'Update Failed',
        'Could not update your availability status. Please check your internet connection.',
      );
    }
  };

  const tripActive = shuttle?.tripStatus === 'in_progress';
  const firstName = profile?.fullName?.trim().split(/\s+/)[0] || 'Driver';
  const nextSchedule = schedules[0];

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerClassName="pb-32">
      <ScreenHeader
        eyebrow="Driver dashboard"
        title={`Hi, ${firstName}`}
        subtitle={profile?.phone ?? 'Your account'}
        action={
          <StatusChip label={isOnline ? 'Online' : 'Offline'} tone={isOnline ? 'success' : 'neutral'} />
        }
      />

      <View className="px-6">
        {/* Deliberately the largest interactive element on this screen — see
            Phase 3 design rationale: a driver needs zero-ambiguity status at a glance. */}
        <Pressable
          className="mb-6 rounded-3xl border border-border bg-surfaceCard p-5"
          style={shadow.card}
          onPress={() => handleToggleOnline(!isOnline)}
        >
          <View className="flex-row items-start justify-between gap-4">
            <View className="flex-1">
              <Text className="text-[11px] font-semibold uppercase tracking-widest text-primaryLight">
                Availability
              </Text>
              <Text className="mt-2 text-xl font-semibold text-textPrimary">
                {isOnline ? "You're online" : "You're offline"}
              </Text>
              <Text className="mt-1.5 text-sm leading-5 text-textSecondary">
                {isOnline
                  ? 'Students can see your shuttle as active.'
                  : 'Go online before starting a trip.'}
              </Text>
            </View>
            <Switch
              value={isOnline}
              onValueChange={handleToggleOnline}
              trackColor={{ false: colors.borderStrong, true: colors.primaryLight }}
              thumbColor="#FFFFFF"
              ios_backgroundColor={colors.border}
              accessibilityLabel="Toggle online status"
            />
          </View>
          <View className="mt-5 h-1.5 overflow-hidden rounded-full bg-surfaceMuted">
            <View
              className="h-full rounded-full bg-primaryLight"
              style={{ width: isOnline ? '100%' : '12%' }}
            />
          </View>
        </Pressable>

        <SectionHeader
          title="Assigned shuttle"
          action={<StatusChip label={tripActive ? 'On trip' : 'Idle'} tone={tripActive ? 'accent' : 'neutral'} />}
        />

        {loading ? (
          <View className="mb-6 items-center rounded-2xl bg-surfaceCard py-8">
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : null}

        {!loading && !shuttle ? (
          <View className="mb-6">
            <EmptyState
              icon={<BusFront size={26} color={colors.textSecondary} />}
              title="No shuttle assigned"
              message="Contact transport administration to get assigned to a shuttle."
            />
          </View>
        ) : null}

        {shuttle ? (
          <View className="mb-6 rounded-3xl border border-border bg-surfaceCard p-5" style={shadow.card}>
            <View className="flex-row items-center gap-3">
              <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primarySoft">
                <BusFront size={22} color={colors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-lg font-semibold text-textPrimary">{shuttle.plateNumber}</Text>
                <Text className="mt-0.5 text-sm text-textSecondary">
                  {route?.name ?? 'No route assigned'}
                </Text>
              </View>
            </View>

            <View className="mt-5 flex-row gap-3">
              <View className="flex-1 rounded-2xl bg-surface px-4 py-3">
                <View className="flex-row items-center gap-1.5">
                  <Users size={13} color={colors.textSecondary} />
                  <Text className="text-[11px] font-semibold uppercase tracking-wide text-textSecondary">
                    Seats
                  </Text>
                </View>
                <Text className="mt-1 text-lg font-semibold text-textPrimary">
                  {shuttle.availableSeats}/{shuttle.capacity}
                </Text>
              </View>
              <View className="flex-1 rounded-2xl bg-surface px-4 py-3">
                <Text className="text-[11px] font-semibold uppercase tracking-wide text-textSecondary">
                  Trip
                </Text>
                <Text className="mt-1 text-base font-semibold text-textPrimary">
                  {tripActive ? 'In progress' : 'Not started'}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => router.push('/(tabs)/trip')}
              accessibilityRole="button"
              className="mt-4 flex-row items-center justify-between rounded-2xl bg-primarySoft px-4 py-3"
            >
              <Text className="text-sm font-semibold text-primary">Open trip controls</Text>
              <Text className="text-lg text-primary">→</Text>
            </Pressable>
          </View>
        ) : null}

        <SectionHeader
          title="Next departure"
          action={<StatusChip label="Active" tone="success" />}
        />

        {scheduleLoading ? (
          <View className="items-center rounded-2xl bg-surfaceCard py-8">
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : nextSchedule ? (
          <View className="rounded-3xl border border-border bg-surfaceCard p-5" style={shadow.card}>
            <View className="flex-row items-center gap-3">
              <View className="h-11 w-11 items-center justify-center rounded-2xl bg-accentSoft">
                <CalendarClock size={21} color={colors.warning} />
              </View>
              <View className="flex-1">
                <Text className="text-lg font-semibold text-textPrimary">
                  {nextSchedule.departureTime}
                </Text>
                <Text className="mt-0.5 text-sm text-textSecondary">
                  {route?.name ?? 'Assigned route'}
                </Text>
              </View>
            </View>
            <Text className="mt-4 text-xs text-textSecondary">
              Runs on {nextSchedule.daysOfWeek.join(', ')}
            </Text>
          </View>
        ) : (
          <EmptyState
            icon={<CalendarClock size={26} color={colors.textSecondary} />}
            title="No departures yet"
            message="Your active schedule slots will appear here once assigned."
          />
        )}
      </View>
    </ScrollView>
  );
}
