import { BusFront } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { colors, shadow } from '../../constants/theme';

/**
 * Temporary brand placeholder — intentionally icon + type only.
 * When the designer supplies the real logo, replace this component's inside;
 * every screen picks up the change from here.
 */
export function BrandMark({
  compact = false,
  caption = 'Driver app',
}: {
  compact?: boolean;
  caption?: string;
}) {
  return (
    <View className="items-center">
      <View
        className={`items-center justify-center rounded-2xl bg-primary ${
          compact ? 'h-11 w-11' : 'h-14 w-14'
        }`}
        style={shadow.card}
      >
        <BusFront size={compact ? 20 : 26} color={colors.accent} />
      </View>
      {!compact ? (
        <>
          <Text className="mt-4 text-[11px] font-semibold uppercase tracking-widest text-primaryLight">
            AAUA campus shuttle
          </Text>
          <Text className="mt-1 text-2xl font-semibold text-textPrimary">Campus shuttle</Text>
          <Text className="mt-0.5 text-sm text-textSecondary">{caption}</Text>
        </>
      ) : null}
    </View>
  );
}
