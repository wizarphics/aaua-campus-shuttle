import { Text, View } from 'react-native';

type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral' | 'accent';

const TONES: Record<Tone, string> = {
  primary: 'bg-primarySoft text-primary',
  success: 'bg-primarySoft text-primaryLight',
  warning: 'bg-accentSoft text-warning',
  danger: 'bg-[#FBE9E9] text-danger',
  neutral: 'bg-surfaceMuted text-textSecondary',
  accent: 'bg-accent text-primaryDark',
};

export function StatusChip({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: Tone;
}) {
  return (
    <View className={`self-start rounded-full px-2.5 py-1 ${TONES[tone]}`}>
      <Text className="text-[11px] font-semibold">{label}</Text>
    </View>
  );
}
