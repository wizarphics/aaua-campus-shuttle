import { GraduationCap, LogOut, Mail, Phone, Star, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Button } from '../../components/ui/Button';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { TextField } from '../../components/ui/TextField';
import { BottomNav } from '../../components/layout/BottomNav';
import { colors, shadow } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { submitFeedback } from '../../hooks/useFeedback';

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string }) {
  return (
    <View className="flex-row items-center gap-3 border-b border-border py-3 last:border-b-0">
      <View className="h-8 w-8 items-center justify-center rounded-xl bg-surfaceMuted">{icon}</View>
      <View className="flex-1">
        <Text className="text-[10px] uppercase tracking-wide text-textSecondary">{label}</Text>
        <Text className="mt-0.5 text-sm font-medium text-textPrimary">{value ?? '—'}</Text>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const { profile, logout } = useAuth();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const initials = (profile?.fullName ?? 'Student')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleSubmitFeedback = async () => {
    if (!profile || rating === 0) return;
    setSubmitting(true);
    try {
      await submitFeedback(profile.uid, rating, comment);
      setRating(0);
      setComment('');
      Alert.alert('Thank you', 'Your feedback helps improve the shuttle service.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View className="flex-1 bg-surface">
      <ScrollView contentContainerClassName="pb-32">
        <ScreenHeader eyebrow="Your account" title="Profile" />

        <View className="px-6">
          <View className="mb-5 flex-row items-center gap-4 rounded-3xl bg-primary p-5" style={shadow.card}>
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <Text className="text-lg font-semibold text-accent">{initials}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-lg font-semibold text-white">{profile?.fullName ?? 'Student'}</Text>
              <Text className="mt-0.5 text-xs text-white/70">AAUA community member</Text>
            </View>
          </View>

          <View className="mb-5 rounded-3xl border border-border bg-surfaceCard px-5 py-2" style={shadow.card}>
            <DetailRow
              icon={<GraduationCap size={16} color={colors.primary} />}
              label="Matric number"
              value={profile?.matricNumber}
            />
            <DetailRow
              icon={<Mail size={16} color={colors.primary} />}
              label="Email"
              value={profile?.email}
            />
            <DetailRow
              icon={<Phone size={16} color={colors.primary} />}
              label="Phone"
              value={profile?.phone}
            />
            <DetailRow
              icon={<UserRound size={16} color={colors.primary} />}
              label="Account"
              value={profile ? 'Verified student' : undefined}
            />
          </View>

          <View className="mb-5 rounded-3xl border border-border bg-surfaceCard p-5" style={shadow.card}>
            <Text className="text-base font-semibold text-textPrimary">Rate the service</Text>
            <Text className="mt-1 text-xs leading-4 text-textSecondary">
              Your feedback feeds into the transport office's reports.
            </Text>

            <View className="my-4 flex-row gap-1.5">
              {[1, 2, 3, 4, 5].map((value) => (
                <Pressable
                  key={value}
                  onPress={() => setRating(value)}
                  accessibilityRole="button"
                  accessibilityLabel={`${value} star${value > 1 ? 's' : ''}`}
                  className="h-11 w-11 items-center justify-center"
                >
                  <Star
                    size={28}
                    color={colors.accent}
                    fill={value <= rating ? colors.accent : 'transparent'}
                  />
                </Pressable>
              ))}
            </View>

            <TextField
              label="Comment (optional)"
              placeholder="What went well, or what could be better?"
              value={comment}
              onChangeText={setComment}
              multiline
              numberOfLines={3}
            />

            <Button
              label="Submit feedback"
              onPress={handleSubmitFeedback}
              loading={submitting}
              disabled={rating === 0}
            />
          </View>

          <Button label="Log out" onPress={logout} variant="ghost" icon={<LogOut size={17} color={colors.primary} />} />
        </View>
      </ScrollView>
      <BottomNav />
    </View>
  );
}
