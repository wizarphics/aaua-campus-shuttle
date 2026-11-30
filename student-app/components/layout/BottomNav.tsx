import { usePathname, useRouter } from 'expo-router';
import { Bell, LayoutDashboard, Route as RouteIcon, User } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, shadow } from '../../constants/theme';

const TABS = [
  { href: '/(tabs)', label: 'Home', icon: LayoutDashboard },
  { href: '/(tabs)/routes', label: 'Routes', icon: RouteIcon },
  { href: '/(tabs)/notifications', label: 'Alerts', icon: Bell },
  { href: '/(tabs)/profile', label: 'Profile', icon: User },
] as const;

/** A floating bar kept on the four root screens; Results and Track are pushed
 * on top of the stack and deliberately don't render it. */
export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="absolute bottom-0 left-0 right-0 px-4"
      style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      pointerEvents="box-none"
    >
      <View
        className="flex-row rounded-3xl border border-border bg-surfaceCard/95 p-1.5"
        style={shadow.floating}
      >
        {TABS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === '/(tabs)' ? pathname === '/' || pathname === '/(tabs)' : pathname === href;

          return (
            <Pressable
              key={href}
              onPress={() => router.replace(href)}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: isActive }}
              className={`flex-1 items-center rounded-2xl py-2.5 ${
                isActive ? 'bg-primarySoft' : ''
              }`}
            >
              <Icon color={isActive ? colors.primary : colors.textSecondary} size={20} />
              <Text
                className={`mt-1 text-[10px] ${isActive ? 'font-semibold text-primary' : 'text-textSecondary'}`}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
