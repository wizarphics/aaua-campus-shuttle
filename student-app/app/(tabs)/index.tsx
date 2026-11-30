import { useRouter } from 'expo-router';
import { ArrowRight, ArrowUpDown, Bell, BusFront, Route as RouteIcon, Users } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { StopPicker } from '../../components/ui/StopPicker';
import { BottomNav } from '../../components/layout/BottomNav';
import { colors, shadow } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { useRoutes } from '../../hooks/useRoutes';
import { useShuttles } from '../../hooks/useShuttles';
import { getAllStopNames } from '../../lib/matching';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardScreen() {
  const { profile } = useAuth();
  const { routes, loading: routesLoading } = useRoutes();
  const { shuttles, loading: shuttlesLoading } = useShuttles();
  const router = useRouter();

  const [origin, setOrigin] = useState<string | null>(null);
  const [destination, setDestination] = useState<string | null>(null);

  const stopNames = getAllStopNames(routes);
  const activeShuttles = shuttles.filter((s) => s.tripStatus === 'in_progress');

  const handleFindShuttle = () => {
    if (!origin || !destination) return;
    router.push({
      pathname: '/(tabs)/results',
      params: { origin, destination },
    });
  };

  const swapStops = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  return (
    <View className="flex-1 bg-surface">
      <ScrollView contentContainerClassName="pb-32">
        <ScreenHeader
          eyebrow="AAUA campus shuttle"
          title={`${greeting()}, ${profile?.fullName?.split(' ')[0] ?? 'there'}`}
          subtitle="Find your ride and track it in real time."
        />

        <View className="px-6">
          {/* Hero */}
          <View
            className="relative mb-5 overflow-hidden rounded-3xl bg-primary p-6"
            style={shadow.card}
          >
            <View className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-primaryLight/40" />
            <View className="absolute -bottom-16 right-16 h-32 w-32 rounded-full border-[18px] border-accent/25" />
            <View className="relative">
              <View className="mb-4 w-fit rounded-full bg-white/15 px-3 py-1.5">
                <Text className="text-[11px] font-semibold uppercase tracking-wide text-accent">
                  Ride with confidence
                </Text>
              </View>
              <Text className="text-[26px] font-semibold leading-8 text-white">
                Where are you going?
              </Text>
              <Text className="mt-2 max-w-[85%] text-sm leading-5 text-white/70">
                Pick your pick-up and drop-off stops to see the shuttles heading your way.
              </Text>
            </View>
          </View>

          {/* Trip planner */}
          <View className="rounded-3xl border border-border bg-surfaceCard p-5" style={shadow.card}>
            <View className="mb-4 flex-row items-center gap-2">
              <View className="h-8 w-8 items-center justify-center rounded-xl bg-primarySoft">
                <BusFront size={17} color={colors.primary} />
              </View>
              <Text className="text-base font-semibold text-textPrimary">Plan your trip</Text>
            </View>

            {routesLoading ? (
              <Text className="py-4 text-sm text-textSecondary">Loading campus stops…</Text>
            ) : null}

            {!routesLoading && stopNames.length === 0 ? (
              <EmptyState
                title="No stops published yet"
                message="Check back once transport administration has added the campus routes."
              />
            ) : null}

            {stopNames.length > 0 ? (
              <>
                <StopPicker
                  label="Pick-up"
                  value={origin}
                  options={stopNames}
                  onSelect={setOrigin}
                  placeholder="Where are you now?"
                  accent
                />
                <View className="-mt-5 mb-2 flex-row justify-end pr-1">
                  <Pressable
                    onPress={swapStops}
                    accessibilityRole="button"
                    accessibilityLabel="Swap pick-up and drop-off"
                    className="h-10 w-10 items-center justify-center rounded-full border border-border bg-surfaceCard"
                    style={shadow.card}
                  >
                    <ArrowUpDown size={17} color={colors.primary} />
                  </Pressable>
                </View>
                <StopPicker
                  label="Drop-off"
                  value={destination}
                  options={stopNames}
                  onSelect={setDestination}
                  placeholder="Where are you headed?"
                />

                {origin && destination && origin === destination ? (
                  <Text className="mb-2 text-xs text-danger">
                    Choose two different stops.
                  </Text>
                ) : null}

                <Button
                  label="Find my shuttle"
                  onPress={handleFindShuttle}
                  disabled={!origin || !destination || origin === destination}
                  icon={<ArrowRight size={18} color="#FFFFFF" />}
                />
              </>
            ) : null}
          </View>

          {/* Live activity */}
          <View className="mt-7">
            <SectionHeader
              title="On campus now"
              action={
                <Pressable onPress={() => router.push('/(tabs)/routes')} accessibilityRole="button">
                  <Text className="text-xs font-semibold text-primary">See routes</Text>
                </Pressable>
              }
            />
            {shuttlesLoading ? (
              <Text className="text-sm text-textSecondary">Checking live shuttles…</Text>
            ) : activeShuttles.length === 0 ? (
              <EmptyState
                title="No shuttles are on a trip"
                message="Active shuttles will appear here as soon as drivers start their trips."
              />
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-6 px-6">
                {activeShuttles.map((shuttle) => (
                  <View
                    key={shuttle.id}
                    className="mr-3 w-44 rounded-2xl border border-border bg-surfaceCard p-4"
                    style={shadow.card}
                  >
                    <View className="mb-3 flex-row items-center justify-between">
                      <BusFront size={18} color={colors.primary} />
                      <View className="h-2 w-2 rounded-full bg-success" />
                    </View>
                    <Text className="text-sm font-semibold text-textPrimary">
                      {shuttle.plateNumber}
                    </Text>
                    <View className="mt-2 flex-row items-center gap-1.5">
                      <Users size={13} color={colors.textSecondary} />
                      <Text className="text-xs text-textSecondary">
                        {shuttle.availableSeats}/{shuttle.capacity} seats left
                      </Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Quick links */}
          <View className="mt-7 flex-row gap-3">
            <Pressable
              onPress={() => router.push('/(tabs)/routes')}
              className="flex-1 flex-row items-center gap-3 rounded-2xl border border-border bg-surfaceCard p-4"
              accessibilityRole="button"
            >
              <RouteIcon size={18} color={colors.primary} />
              <Text className="flex-1 text-sm font-semibold text-textPrimary">Routes</Text>
              <ArrowRight size={15} color={colors.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/notifications')}
              className="flex-1 flex-row items-center gap-3 rounded-2xl border border-border bg-surfaceCard p-4"
              accessibilityRole="button"
            >
              <Bell size={18} color={colors.primary} />
              <Text className="flex-1 text-sm font-semibold text-textPrimary">Alerts</Text>
              <ArrowRight size={15} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
      <BottomNav />
    </View>
  );
}
