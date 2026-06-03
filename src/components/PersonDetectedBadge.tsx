import React, { useEffect } from 'react';
import { StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { COLORS } from '../utils/constants';

interface PersonDetectedBadgeProps {
  isReady: boolean;
  isPersonDetected: boolean;
}

export function PersonDetectedBadge({
  isReady,
  isPersonDetected,
}: PersonDetectedBadgeProps) {
  const pulseOpacity = useSharedValue(1);

  useEffect(() => {
    if (isReady && isPersonDetected) {
      pulseOpacity.value = withRepeat(
        withSequence(
          withTiming(0.4, { duration: 600 }),
          withTiming(1.0, { duration: 600 })
        ),
        -1, // infinite
        true
      );
    } else {
      pulseOpacity.value = 1;
    }
  }, [isReady, isPersonDetected]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
  }));

  if (!isReady) {
    return (
      <View style={[styles.badge, styles.loadingBadge]}>
        <ActivityIndicator size="small" color={COLORS.accentCyan} />
        <Text style={[styles.badgeText, { color: COLORS.accentCyan }]}>Loading Model...</Text>
      </View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.badge,
        isPersonDetected ? styles.detectedBadge : styles.noPersonBadge,
        isPersonDetected && animatedStyle,
      ]}
    >
      <View
        style={[
          styles.dot,
          { backgroundColor: isPersonDetected ? COLORS.success : '#6B7280' }
        ]}
      />
      <Text style={styles.badgeText}>
        {isPersonDetected ? 'Person Detected' : 'No Person'}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
    borderWidth: 1,
  },
  loadingBadge: {
    backgroundColor: 'rgba(0, 245, 255, 0.05)',
    borderColor: 'rgba(0, 245, 255, 0.25)',
  },
  detectedBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.08)',
    borderColor: 'rgba(34, 197, 94, 0.25)',
  },
  noPersonBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
