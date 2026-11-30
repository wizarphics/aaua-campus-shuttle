import { Bell, Megaphone } from 'lucide-react-native';
import { ScrollView, Text, View } from 'react-native';
import { BottomNav } from '../../components/layout/BottomNav';
import { EmptyState } from '../../components/ui/EmptyState';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { StatusChip } from '../../components/ui/StatusChip';
import { colors, shadow } from '../../constants/theme';
import { useNotifications } from '../../hooks/useNotifications';

function timeLabel(timestamp: number) {
  const date = new Date(timestamp);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) return `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  return date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function NotificationsScreen() {
  const { notifications, loading } = useNotifications();

  return (
    <View className="flex-1 bg-surface">
      <ScrollView contentContainerClassName="pb-32">
        <ScreenHeader
          eyebrow="Stay in the loop"
          title="Notifications"
          subtitle="Announcements from the transport office."
        />

        <View className="px-6">
          {loading ? <Text className="text-sm text-textSecondary">Loading…</Text> : null}

          {!loading && notifications.length === 0 ? (
            <EmptyState
              icon={<Bell size={26} color={colors.primary} />}
              title="You're all caught up"
              message="Campus announcements will show up here."
            />
          ) : null}

          {notifications.map((n) => {
            const isNew = Date.now() - n.createdAt < 24 * 60 * 60 * 1000;
            return (
              <View
                key={n.id}
                className="mb-3 rounded-2xl border border-border bg-surfaceCard p-4"
                style={shadow.card}
              >
                <View className="mb-2 flex-row items-start justify-between gap-3">
                  <View className="flex-row items-center gap-2 flex-1">
                    <View className="h-8 w-8 items-center justify-center rounded-xl bg-primarySoft">
                      <Megaphone size={15} color={colors.primary} />
                    </View>
                    <Text className="flex-1 text-sm font-semibold text-textPrimary">{n.title}</Text>
                  </View>
                  {isNew ? <StatusChip label="New" tone="accent" /> : null}
                </View>
                <Text className="text-sm leading-5 text-textSecondary">{n.message}</Text>
                <Text className="mt-3 text-[11px] text-textSecondary/80">{timeLabel(n.createdAt)}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
      <BottomNav />
    </View>
  );
}
