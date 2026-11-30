import { Check, ChevronDown, MapPin, Search, X } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../constants/theme';

interface StopPickerProps {
  label: string;
  value: string | null;
  options: string[];
  onSelect: (stopName: string) => void;
  placeholder?: string;
  accent?: boolean;
}

export function StopPicker({
  label,
  value,
  options,
  onSelect,
  placeholder,
  accent = false,
}: StopPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const insets = useSafeAreaInsets();

  const filtered = options.filter((option) => option.toLowerCase().includes(query.toLowerCase()));

  const handleSelect = (option: string) => {
    onSelect(option);
    setOpen(false);
    setQuery('');
  };

  return (
    <View className="mb-3 w-full">
      <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-textSecondary">
        {label}
      </Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label}
        className={`w-full flex-row items-center gap-3 rounded-2xl border px-4 py-3.5 ${
          accent ? 'border-primaryLight bg-primarySoft' : 'border-border bg-surfaceCard'
        }`}
        style={{ minHeight: 54 }}
      >
        <MapPin size={18} color={accent ? colors.primary : colors.primaryLight} />
        <Text
          numberOfLines={1}
          className={`flex-1 text-[15px] ${value ? 'font-medium text-textPrimary' : 'text-textSecondary'}`}
        >
          {value ?? placeholder ?? 'Select a stop'}
        </Text>
        <ChevronDown size={17} color={colors.textSecondary} />
      </Pressable>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View className="flex-1 bg-surface">
          <View
            style={{ paddingTop: insets.top + 18 }}
            className="flex-row items-center justify-between border-b border-border bg-surfaceCard px-6 pb-4"
          >
            <View>
              <Text className="text-xs font-semibold uppercase tracking-wide text-primaryLight">
                Choose a stop
              </Text>
              <Text className="mt-1 text-xl font-semibold text-textPrimary">{label}</Text>
            </View>
            <Pressable
              onPress={() => setOpen(false)}
              accessibilityRole="button"
              accessibilityLabel="Close stop picker"
              className="h-10 w-10 items-center justify-center rounded-full bg-surfaceMuted"
            >
              <X size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View className="px-6 pb-3 pt-4">
            <View className="flex-row items-center gap-2 rounded-2xl border border-border bg-surfaceCard px-4">
              <Search size={17} color={colors.textSecondary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search stops"
                placeholderTextColor={colors.textSecondary}
                className="flex-1 py-3.5 text-[15px] text-textPrimary"
                autoFocus
              />
            </View>
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => item}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 32 }}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleSelect(item)}
                accessibilityRole="button"
                className="flex-row items-center justify-between border-b border-border py-4"
              >
                <Text className="flex-1 text-[15px] text-textPrimary">{item}</Text>
                {item === value ? <Check size={18} color={colors.primary} /> : null}
              </Pressable>
            )}
            ListEmptyComponent={
              <Text className="mt-10 text-center text-sm text-textSecondary">
                No stops match your search.
              </Text>
            }
          />
        </View>
      </Modal>
    </View>
  );
}
