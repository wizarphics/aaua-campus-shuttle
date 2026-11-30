import { Linking, Pressable, Text, View } from 'react-native';
import { Button } from '../components/ui/Button';
import { StatusChip } from '../components/ui/StatusChip';
import { AuthShell } from '../components/layout/AuthShell';
import { useDriverAuth } from '../hooks/useDriverAuth';

// Shown when approvalStatus is "pending" or "rejected" (Addendum 1, Section 2).
// This is not a dead end: it explains what's happening and gives a way to
// get help, rather than leaving the driver stuck on a blank screen.
export default function PendingApprovalScreen() {
  const { profile, logout } = useDriverAuth();
  const isRejected = profile?.approvalStatus === 'rejected';

  return (
    <AuthShell
      title={isRejected ? 'Account not approved' : 'Your account is under review'}
      subtitle={
        isRejected
          ? "Your driver account wasn't approved. Contact transport administration for details."
          : `Thanks, ${profile?.fullName ?? 'driver'}. Transport administration needs to confirm your details before you can start driving. This usually doesn't take long.`
      }
      footer={
        <View className="gap-4">
          <Button
            label="Contact transport office"
            variant="secondary"
            onPress={() => Linking.openURL('tel:+2340000000000')}
          />
          <Pressable onPress={logout} accessibilityRole="button">
            <Text className="text-center text-sm font-semibold text-textSecondary">Log out</Text>
          </Pressable>
        </View>
      }
    >
      <View className="items-center">
        <StatusChip
          label={isRejected ? 'Not approved' : 'Pending review'}
          tone={isRejected ? 'danger' : 'warning'}
        />
        <Text className="mt-5 text-sm font-semibold text-textPrimary">What happens next</Text>
        <Text className="mt-2 text-center text-sm leading-5 text-textSecondary">
          {isRejected
            ? 'Reach out to the transport office to resolve the issue, then sign in again.'
            : 'Once approved, you can go online, start trips, and share your live location with students.'}
        </Text>
      </View>
    </AuthShell>
  );
}
