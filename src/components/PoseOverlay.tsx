import { BlurMask, Canvas, Group, Path, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { BoundingBox, PoseTemplate } from '../types/types';
import { COLORS } from '../utils/constants';
import { buildPoseSkiaPaths } from '../utils/poseRenderer';

interface PoseOverlayProps {
  pose: PoseTemplate | null;
  boundingBox: BoundingBox | null;
  isPersonDetected: boolean;
  alignmentScore: number;
}

export function PoseOverlay({
  pose,
  boundingBox,
  isPersonDetected,
  alignmentScore,
}: PoseOverlayProps) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const paths = useMemo(() => {
    if (!pose) return null;
    return buildPoseSkiaPaths(pose, boundingBox, screenWidth, screenHeight);
  }, [pose, boundingBox, screenWidth, screenHeight]);

  // Dynamically change overlay glow colors based on the user's pose alignment accuracy
  // Red/Orange when poor, Cyan when aligning, glowing green when matching perfect!
  const getGlowColor = () => {
    if (!isPersonDetected) return COLORS.accentCyan;
    if (alignmentScore >= 80) return COLORS.success;
    if (alignmentScore >= 45) return '#EAB308'; // glowing gold
    return COLORS.accentMagenta;
  };

  const glowColor = getGlowColor();

  const skiaSkeletonPath = paths ? paths.skeletonPath : Skia.Path.Make();
  const skiaHeadPath = paths ? paths.headPath : Skia.Path.Make();
  const skiaJointsPath = useMemo(() => {
    if (!paths) return Skia.Path.Make();

    const p = Skia.Path.Make();
    paths.jointPoints.forEach((pt) => {
      p.addCircle(pt.x, pt.y, 4);
    });
    return p;
  }, [paths]);

  if (!pose || !paths) return null;

  return (
    <Canvas style={[StyleSheet.absoluteFill as any, { pointerEvents: 'none' }]}>
      <Group opacity={0.6}>
        {/* DRAW GLOWING SKELETON OUTLINE (Thick Blur Mask + Thin Sharp Path) */}
        <Group>
          {/* 12px outer blur glow */}
          <Path
            path={skiaSkeletonPath}
            color={glowColor}
            style="stroke"
            strokeWidth={9}
            strokeCap="round"
            strokeJoin="round"
          >
            <BlurMask blur={12} style="normal" />
          </Path>

          {/* 3px inner sharp neon path */}
          <Path
            path={skiaSkeletonPath}
            color="#FFFFFF"
            style="stroke"
            strokeWidth={3}
            strokeCap="round"
            strokeJoin="round"
          />
        </Group>

        {/* DRAW GLOWING HEAD OUTLINE */}
        <Group>
          {/* Blur head */}
          <Path
            path={skiaHeadPath}
            color={glowColor}
            style="stroke"
            strokeWidth={8}
          >
            <BlurMask blur={10} style="normal" />
          </Path>

          {/* Sharp head */}
          <Path
            path={skiaHeadPath}
            color="#FFFFFF"
            style="stroke"
            strokeWidth={3}
          />
        </Group>

        {/* DRAW PULSING JOINT DOTS */}
        <Group>
          {/* Glowing joint aura */}
          <Path
            path={skiaJointsPath}
            color={glowColor}
          >
            <BlurMask blur={4} style="normal" />
          </Path>

          {/* Sharp core circles */}
          <Path
            path={skiaJointsPath}
            color="#FFFFFF"
          />
        </Group>
      </Group>
    </Canvas>
  );
}
