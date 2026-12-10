import { SymbolView } from 'expo-symbols';
import React from 'react';
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';

import { AniFlixColors, Radii, Spacing } from '@/constants/theme';

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
  onFilterPress?: () => void;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search anime, movies, studios, genres...',
  onSubmit,
  onFilterPress,
  autoFocus = false,
  style,
}: SearchBarProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.innerRow}>
        <SymbolView
          name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
          size={18}
          tintColor={AniFlixColors.textSecondary}
        />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={AniFlixColors.textMuted}
          autoFocus={autoFocus}
          returnKeyType="search"
          onSubmitEditing={onSubmit}
          selectionColor={AniFlixColors.accent}
          style={styles.input}
        />
        {value.length > 0 && (
          <Pressable
            onPress={() => onChangeText('')}
            style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
            accessibilityLabel="Clear search">
            <SymbolView
              name={{ ios: 'xmark.circle.fill', android: 'close', web: 'close' }}
              size={16}
              tintColor={AniFlixColors.textSecondary}
            />
          </Pressable>
        )}
        {onFilterPress && (
          <Pressable
            onPress={onFilterPress}
            style={({ pressed }) => [styles.filterBtn, pressed && styles.pressed]}
            accessibilityLabel="Filter results">
            <SymbolView
              name={{ ios: 'slider.horizontal.3', android: 'tune', web: 'tune' }}
              size={16}
              tintColor={AniFlixColors.text}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    color: AniFlixColors.text,
    fontSize: 15,
    fontWeight: '500',
    paddingVertical: 2,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AniFlixColors.surface,
  },
  filterBtn: {
    width: 32,
    height: 32,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  pressed: {
    opacity: 0.72,
  },
});
