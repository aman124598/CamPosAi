import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import { PoseTemplate } from '../types/types';
import { COLORS, LAYOUT } from '../utils/constants';

interface PoseInfoCardProps {
  pose: PoseTemplate | null;
  alignmentScore: number;
  isPersonDetected: boolean;
}

export function PoseInfoCard({
  pose,
  alignmentScore,
  isPersonDetected,
}: PoseInfoCardProps) {
  const [expanded, setExpanded] = useState(false);

  // Animated slide-in from bottom
  const translateY = useSharedValue(120);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (pose) {
      translateY.value = withSpring(0, { damping: 15, stiffness: 120 });
      opacity.value = withTiming(1, { duration: 400 });
    } else {
      translateY.value = withSpring(120);
      opacity.value = withTiming(0, { duration: 300 });
    }
  }, [pose]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  if (!pose) return null;

  const renderStars = () => {
    const starCount = pose.difficulty === 'easy' ? 1 : pose.difficulty === 'medium' ? 2 : 3;
    return (
      <View style={styles.starsContainer}>
        {Array.from({ length: 3 }).map((_, idx) => (
          <Text
            key={`star-${idx}`}
            style={[
              styles.starText,
              { color: idx < starCount ? '#FBBF24' : 'rgba(255,255,255,0.2)' }
            ]}
          >
            ★
          </Text>
        ))}
      </View>
    );
  };

  const getAlignmentStyle = () => {
    if (alignmentScore >= 80) return { color: COLORS.success, label: 'Perfect Match! ✨' };
    if (alignmentScore >= 45) return { color: '#EAB308', label: 'Aligning... 👤' };
    return { color: COLORS.textSecondary, label: 'No Match' };
  };

  const alignmentInfo = getAlignmentStyle();

  return (
    <Animated.View style={[styles.card, animatedStyle]}>
      <Pressable onPress={() => setExpanded(!expanded)} style={styles.contentContainer}>
        <View style={styles.header}>
          <View style={styles.titleWrapper}>
            <Text style={styles.title}>{pose.name}</Text>
            {renderStars()}
          </View>
          
          {isPersonDetected && (
            <View style={styles.scoreContainer}>
              <Text style={[styles.scoreLabel, { color: alignmentInfo.color }]}>
                {alignmentInfo.label} ({alignmentScore}%)
              </Text>
            </View>
          )}
        </View>

        <Text numberOfLines={expanded ? undefined : 2} style={styles.description}>
          {pose.description}
        </Text>

        {expanded && (
          <View style={styles.expandedContent}>
            <View style={styles.divider} />
            <Text style={styles.sectionHeader}>Pro Tips 💡</Text>
            <Text style={styles.tipsText}>{pose.tips}</Text>
            
            <View style={styles.tagsContainer}>
              {pose.tags.map((tag) => (
                <View key={tag} style={styles.tagChip}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.indicatorContainer}>
          <View style={styles.dragIndicator} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: LAYOUT.windowWidth - 32,
    backgroundColor: COLORS.bgCardDark,
    borderRadius: LAYOUT.cardRadius,
    borderColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 8,
  },
  contentContainer: {
    padding: 18,
    paddingBottom: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  titleWrapper: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 2,
  },
  starText: {
    fontSize: 14,
  },
  scoreContainer: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  scoreLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  expandedContent: {
    marginTop: 12,
    gap: 8,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    width: '100%',
    marginVertical: 4,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accentCyan,
  },
  tipsText: {
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  tagChip: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  indicatorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginTop: 10,
  },
  dragIndicator: {
    width: 32,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
});
