import * as FileSystem from 'expo-file-system';
import { useCallback, useEffect, useRef, useState } from 'react';
import { analyzeSceneWithGemini, suggestPoseTagsWithGemini } from '../engine/geminiVision';
import { analyzeSceneVibe } from '../engine/sceneAnalyzer';
import { VibeCategory } from '../types/types';
import { extractPixelsFromBase64 } from '../utils/colorAnalysis';

export function useSceneAnalysis(
  cameraRef: React.RefObject<any>,
  geminiApiKey?: string,
  isActive: boolean = true
) {
  const [activeVibe, setActiveVibe] = useState<VibeCategory>('nature'); // default suggested vibe
  const [detectedVibe, setDetectedVibe] = useState<VibeCategory>('nature');
  const [dominantColor, setDominantColor] = useState('#00F5FF');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isAutoMode, setIsAutoMode] = useState(true);
  const [poseHintTags, setPoseHintTags] = useState<string[]>([]);

  const analysisTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastPoseHintVibe = useRef<VibeCategory | null>(null);
  const lastPoseHintAt = useRef<number>(0);
  const lastSceneErrorAt = useRef<number>(0);

  // Core scene analysis trigger
  const runSceneAnalysis = useCallback(async () => {
    if (!isActive || !cameraRef.current || isAnalyzing) return;

    try {
      setIsAnalyzing(true);

      // 1. Take a low-res photo to perform analysis without halting camera streams
      const photo = await cameraRef.current.takePhoto({
        flash: 'off',
        enableAutoRedEyeReduction: false,
        enableShutterSound: false,
      });

      if (photo && photo.path) {
        // Read file into base64
        const base64Data = await FileSystem.readAsStringAsync(photo.path, {
          encoding: FileSystem.EncodingType.Base64,
        });

        // Clean up temporary photo file to save space
        try {
          await FileSystem.deleteAsync(photo.path, { idempotent: true });
        } catch (_) { }

        let newVibe: VibeCategory | null = null;

        // 2. Cloud-powered Gemini Vision API path (if Key is configured)
        if (geminiApiKey || process.env.EXPO_PUBLIC_GEMINI_API_KEY) {
          newVibe = await analyzeSceneWithGemini(base64Data, geminiApiKey);
        }

        // 3. Local on-device Skia color heuristic fallback path
        const pixels = extractPixelsFromBase64(base64Data, 300);
        const localAnalysis = analyzeSceneVibe(pixels);

        const finalVibe = newVibe || localAnalysis.category;

        setDetectedVibe(finalVibe);
        setDominantColor(localAnalysis.dominantColor);

        const now = Date.now();
        const shouldRefreshHints =
          lastPoseHintVibe.current !== finalVibe || now - lastPoseHintAt.current > 30000;

        if (shouldRefreshHints && (geminiApiKey || process.env.EXPO_PUBLIC_GEMINI_API_KEY)) {
          const suggested = await suggestPoseTagsWithGemini({
            vibe: finalVibe,
            dominantColor: localAnalysis.dominantColor,
          }, geminiApiKey);

          if (suggested && suggested.length > 0) {
            setPoseHintTags(suggested);
            lastPoseHintVibe.current = finalVibe;
            lastPoseHintAt.current = now;
          }
        }

        // Update active selection if auto mode is enabled
        if (isAutoMode) {
          setActiveVibe(finalVibe);
        }
      }
    } catch (error) {
      const now = Date.now();
      if (now - lastSceneErrorAt.current > 15000) {
        console.log('Scene analysis failed or photo not ready (normal during init).');
        lastSceneErrorAt.current = now;
      }
    } finally {
      setIsAnalyzing(false);
    }
  }, [isActive, cameraRef, geminiApiKey, isAutoMode, isAnalyzing]);

  // Set up periodic analysis interval (every 6 seconds to optimize battery)
  useEffect(() => {
    if (isActive && isAutoMode) {
      // Run once initially after a 3s delay to let camera warm up
      const initialDelay = setTimeout(() => {
        runSceneAnalysis();
      }, 3000);

      analysisTimer.current = setInterval(() => {
        runSceneAnalysis();
      }, 7000);

      return () => {
        clearTimeout(initialDelay);
        if (analysisTimer.current) clearInterval(analysisTimer.current);
      };
    }
  }, [isActive, isAutoMode, runSceneAnalysis]);

  // Public setter to manually override the vibe chip selection
  const selectVibeManually = useCallback((vibe: VibeCategory) => {
    if (vibe === 'auto') {
      setIsAutoMode(true);
      setActiveVibe(detectedVibe);
    } else {
      setIsAutoMode(false);
      setActiveVibe(vibe);
    }
  }, [detectedVibe]);

  return {
    activeVibe,
    detectedVibe,
    dominantColor,
    isAnalyzing,
    isAutoMode,
    poseHintTags,
    selectVibeManually,
    triggerManualAnalysis: runSceneAnalysis,
  };
}
export const SCENE_MODES = { AUTO: 'auto', MANUAL: 'manual' };
