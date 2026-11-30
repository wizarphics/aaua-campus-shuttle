import { CalendarClock, Clock3 } from 'lucide-react-native';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { colors, shadow } from '../../constants/theme';
import { EmptyState } from '../../components/ui/EmptyState';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { StatusChip } from '../../components/ui/StatusChip';
import { useDriverSchedule } from '../../hooks/useDriverSchedule';
import { useShuttle } from '../../hooks/useShuttle';

export default function DriverScheduleScreen() {
  const { schedules, loading } = useDriverSchedule();
  const { route } = useShuttle();

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerClassName="pb-32">
      <ScreenHeader
        eyebrow="Your assignments"
        title="Schedule"
        subtitle="Active departure slots assigned to you"
      />

      <View className="px-6">
        <SectionHeader
          title="Active slots"
          action={<StatusChip label={`${schedules.length} active`} tone="success" />}
        />

        {loading ? (
          <View className="items-center rounded-2xl bg-surfaceCard py-10">
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : null}

        {!loading && schedules.length === 0 ? (
          <EmptyState
            icon={<CalendarClock size={26} color={colors.textSecondary} />}
            title="No schedule slots yet"
            message="Contact transport administration if you expect to see assigned departures here."
          />
        ) : null}

        {schedules.map((schedule) => (
          <View
            key={schedule.id}
            className="mb-3 flex-row items-center gap-4 rounded-3xl border border-border bg-surfaceCard p-4"
            style={shadow.card}
          >
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primarySoft">
              <Clock3 size={22} color={colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-lg font-semibold text-textPrimary">
                {schedule.departureTime}
              </Text>
              <Text className="mt-0.5 text-sm text-textSecondary">
                {route?.name ?? 'Assigned route'}
              </Text>
              <Text className="mt-2 text-xs text-textSecondary">
                {schedule.daysOfWeek.join(', ')}
              </Text>
            </View>
            <StatusChip label="Active" tone="success" />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
