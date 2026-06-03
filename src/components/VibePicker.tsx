import React from 'react';
import { StyleSheet, Text, Pressable, FlatList, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { VibeCategory } from '../types/types';
import { COLORS, LAYOUT } from '../utils/constants';

interface VibePickerProps {
  activeVibe: VibeCategory;
  isAutoMode: boolean;
  detectedVibe: VibeCategory;
  onSelectVibe: (vibe: VibeCategory) => void;
}

interface VibeItem {
  id: VibeCategory;
  label: string;
  emoji: string;
}

const VIBE_CATEGORIES: VibeItem[] = [
  { id: 'auto', label: 'Auto ✨', emoji: '' },
  { id: 'urban', label: 'Urban', emoji: '🏙️' },
  { id: 'nature', label: 'Nature', emoji: '🌿' },
  { id: 'beach', label: 'Beach', emoji: '🏖️' },
  { id: 'portrait', label: 'Portrait', emoji: '📸' },
  { id: 'dramatic', label: 'Dramatic', emoji: '🎭' },
  { id: 'fun', label: 'Fun', emoji: '🎉' },
  { id: 'couple', label: 'Couple', emoji: '💑' },
  { id: 'indoor', label: 'Indoor', emoji: '🪑' },
];

export function VibePicker({
  activeVibe,
  isAutoMode,
  detectedVibe,
  onSelectVibe,
}: VibePickerProps) {
  
  const handleSelect = (vibeId: VibeCategory) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSelectVibe(vibeId);
  };

  const renderItem = ({ item }: { item: VibeItem }) => {
    const isAutoItem = item.id === 'auto';
    const isActive = isAutoItem ? isAutoMode : (!isAutoMode && activeVibe === item.id);
    
    // For auto chip, show what is currently auto-detected alongside it
    const displayLabel = isAutoItem 
      ? `Auto: ${VIBE_CATEGORIES.find(v => v.id === detectedVibe)?.label || detectedVibe}`
      : `${item.emoji} ${item.label}`;

    return (
      <Pressable
        onPress={() => handleSelect(item.id)}
        style={({ pressed }) => [
          styles.chip,
          isActive && styles.activeChip,
          pressed && styles.pressedChip,
        ]}
      >
        <Text style={[styles.chipText, isActive && styles.activeChipText]}>
          {displayLabel}
        </Text>
        {isActive && <View style={styles.activeDot} />}
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={VIBE_CATEGORIES}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingVertical: 12,
  },
  listContent: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: LAYOUT.chipRadius,
    backgroundColor: COLORS.bgCard,
    borderColor: COLORS.borderLight,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  activeChip: {
    backgroundColor: 'rgba(0, 245, 255, 0.12)',
    borderColor: COLORS.accentCyan,
    shadowColor: COLORS.accentCyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  pressedChip: {
    transform: [{ scale: 0.95 }],
    opacity: 0.8,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  activeChipText: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accentCyan,
    marginLeft: 2,
  },
});
