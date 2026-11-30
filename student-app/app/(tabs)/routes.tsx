import { ChevronDown, Clock3, MapPin, Route as RouteIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BottomNav } from '../../components/layout/BottomNav';
import { EmptyState } from '../../components/ui/EmptyState';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { colors, shadow } from '../../constants/theme';
import { useRoutes } from '../../hooks/useRoutes';
import { useSchedules } from '../../hooks/useSchedules';

export default function RoutesScreen() {
  const { routes, loading: routesLoading } = useRoutes();
  const { schedules, loading: schedulesLoading } = useSchedules();
  const [expandedRouteId, setExpandedRouteId] = useState<string | null>(null);

  return (
    <View className="flex-1 bg-surface">
      <ScrollView contentContainerClassName="pb-32">
        <ScreenHeader
          eyebrow="Campus network"
          title="Routes & schedules"
          subtitle="Browse every stop and departure time."
        />

        <View className="px-6">
          {routesLoading ? (
            <Text className="text-sm text-textSecondary">Loading routes…</Text>
          ) : null}

          {!routesLoading && routes.length === 0 ? (
            <EmptyState
              icon={<RouteIcon size={26} color={colors.primary} />}
              title="No routes yet"
              message="Campus routes will appear here once they're published."
            />
          ) : null}

          {routes.map((route) => {
            const isExpanded = expandedRouteId === route.id;
            const routeSchedules = schedules.filter((s) => s.routeId === route.id && s.isActive);

            return (
              <View
                key={route.id}
                className="mb-4 overflow-hidden rounded-3xl border border-border bg-surfaceCard"
                style={shadow.card}
              >
                <Pressable
                  onPress={() => setExpandedRouteId(isExpanded ? null : route.id)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isExpanded }}
                  className="flex-row items-center gap-3 p-5"
                >
                  <View className="h-10 w-10 items-center justify-center rounded-2xl bg-primarySoft">
                    <RouteIcon size={19} color={colors.primary} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-base font-semibold text-textPrimary">{route.name}</Text>
                    <Text className="mt-0.5 text-xs text-textSecondary">
                      {route.stops.length} stops
                    </Text>
                  </View>
                  <ChevronDown
                    size={18}
                    color={colors.textSecondary}
                    style={{ transform: [{ rotate: isExpanded ? '180deg' : '0deg' }] }}
                  />
                </Pressable>

                {!schedulesLoading && routeSchedules.length > 0 ? (
                  <View className="flex-row flex-wrap gap-2 px-5 pb-4">
                    {routeSchedules.map((s) => (
                      <View
                        key={s.id}
                        className="flex-row items-center gap-1.5 rounded-full bg-accentSoft px-3 py-1.5"
                      >
                        <Clock3 size={12} color={colors.warning} />
                        <Text className="text-xs font-medium text-primary">{s.departureTime}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {isExpanded ? (
                  <View className="border-t border-border bg-surfaceMuted/60 px-5 py-4">
                    {route.stops.map((stop, index) => (
                      <View key={stop.order} className="flex-row gap-3">
                        <View className="w-5 items-center">
                          <View className="h-2.5 w-2.5 rounded-full border-2 border-primaryLight bg-surfaceCard" />
                          {index < route.stops.length - 1 ? (
                            <View className="w-px flex-1 bg-borderStrong" />
                          ) : null}
                        </View>
                        <View className="mb-4 flex-1">
                          <Text className="text-sm font-medium text-textPrimary">{stop.name}</Text>
                          <Text className="mt-0.5 text-[11px] text-textSecondary">
                            Stop {stop.order}
                          </Text>
                        </View>
                      </View>
                    ))}
                    <View className="flex-row items-center gap-2 pt-1">
                      <MapPin size={14} color={colors.primaryLight} />
                      <Text className="text-[11px] text-textSecondary">
                        Times are estimates and depend on traffic.
                      </Text>
                    </View>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </ScrollView>
      <BottomNav />
    </View>
  );
}
