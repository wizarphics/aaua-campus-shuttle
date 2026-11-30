import { BadgeCheck, BusFront, Phone, User } from 'lucide-react-native';
import { ScrollView, Text, View } from 'react-native';
import { Button } from '../../components/ui/Button';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { StatusChip } from '../../components/ui/StatusChip';
import { colors, shadow } from '../../constants/theme';
import { useDriverAuth } from '../../hooks/useDriverAuth';
import { useShuttle } from '../../hooks/useShuttle';

export default function DriverProfileScreen() {
  const { profile, logout } = useDriverAuth();
  const { shuttle } = useShuttle();

  const approvalTone =
    profile?.approvalStatus === 'approved'
      ? 'success'
      : profile?.approvalStatus === 'pending'
        ? 'warning'
        : 'danger';
  const isOnline = profile?.status === 'online';

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerClassName="pb-32">
      <ScreenHeader
        eyebrow="Your account"
        title="Profile"
        subtitle="Driver details and account status"
      />

      <View className="px-6">
        <View className="mb-6 rounded-3xl border border-border bg-surfaceCard p-5" style={shadow.card}>
          <View className="flex-row items-center gap-4">
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary">
              <User size={24} color={colors.accent} />
            </View>
            <View className="flex-1">
              <Text className="text-lg font-semibold text-textPrimary">
                {profile?.fullName ?? 'Driver'}
              </Text>
              <View className="mt-1 flex-row items-center gap-1.5">
                <Phone size={13} color={colors.textSecondary} />
                <Text className="text-sm text-textSecondary">{profile?.phone ?? '—'}</Text>
              </View>
            </View>
          </View>

          <View className="mt-5 flex-row flex-wrap gap-2">
            <StatusChip
              label={profile?.approvalStatus ?? 'pending'}
              tone={approvalTone}
            />
            <StatusChip label={isOnline ? 'Online' : 'Offline'} tone={isOnline ? 'success' : 'neutral'} />
          </View>
        </View>

        <View className="mb-6 rounded-3xl border border-border bg-surfaceCard p-5" style={shadow.card}>
          <View className="mb-4 flex-row items-center gap-2">
            <BadgeCheck size={18} color={colors.primaryLight} />
            <Text className="text-base font-semibold text-textPrimary">Assignment</Text>
          </View>
          {shuttle ? (
            <View className="flex-row items-center gap-3 rounded-2xl bg-surface px-4 py-3">
              <BusFront size={20} color={colors.primary} />
              <View>
                <Text className="text-sm font-semibold text-textPrimary">{shuttle.plateNumber}</Text>
                <Text className="mt-0.5 text-xs text-textSecondary">
                  {shuttle.availableSeats}/{shuttle.capacity} seats available
                </Text>
              </View>
            </View>
          ) : (
            <Text className="text-sm text-textSecondary">No shuttle assigned yet.</Text>
          )}
        </View>

        <Button label="Log out" onPress={logout} variant="danger" />
      </View>
    </ScrollView>
  );
}
