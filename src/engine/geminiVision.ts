import { VibeCategory } from '../types/types';

// Simple direct HTTP client to hit Gemini API with zero native dependencies
export async function analyzeSceneWithGemini(
  base64Image: string,
  apiKey?: string
): Promise<VibeCategory | null> {
  const key = apiKey || process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!key) {
    console.log('Gemini API Key is not configured. Falling back to local scene analysis.');
    return null;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`;

  const payload = {
    contents: [
      {
        parts: [
          {
            text: "Analyze this camera frame. Classify the main theme, aesthetic, or vibe of the setting. Choose EXACTLY one option from this list: 'urban', 'nature', 'beach', 'portrait', 'dramatic', 'fun', 'couple', 'indoor'. Return only that single word in lowercase. Do not include any punctuation, explanation, or extra characters. Example response: urban"
          },
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 10
    }
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.warn('Gemini Vision API error response:', errorText);
      return null;
    }

    const json = await response.json();
    const textResult = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()?.toLowerCase();

    if (textResult) {
      console.log('Gemini Vision successfully detected vibe:', textResult);
      const validCategories: VibeCategory[] = [
        'urban', 'nature', 'beach', 'portrait', 'dramatic', 'fun', 'couple', 'indoor'
      ];
      if (validCategories.includes(textResult as VibeCategory)) {
        return textResult as VibeCategory;
      }
    }
    return null;
  } catch (error) {
    console.error('Failed to run Gemini Vision scene analysis:', error);
    return null;
  }
}
export const DEFAULT_GEMINI_VIBE_ANALYSIS_PROMPT = "Explain the vibe of this photo...";

const POSE_TAGS = [
  'cinematic', 'editorial', 'dynamic', 'bold', 'elegant', 'soft', 'minimal', 'symmetry',
  'silhouette', 'backlight', 'motion', 'street', 'candid', 'confident', 'moody', 'dramatic',
  'playful', 'sporty', 'romantic', 'cozy', 'retro', 'profile', 'leaning', 'walking', 'sitting'
];

export async function suggestPoseTagsWithGemini(
  context: { vibe: VibeCategory; dominantColor?: string },
  apiKey?: string
): Promise<string[] | null> {
  const key = apiKey || process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!key) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`;
  const colorNote = context.dominantColor ? ` Dominant color: ${context.dominantColor}.` : '';

  const payload = {
    contents: [
      {
        parts: [
          {
            text:
              `You are a photo director. Given the vibe "${context.vibe}", suggest 3 pose tags from this allowlist only: ${POSE_TAGS.join(
                ', '
              )}.` +
              `${colorNote} Return ONLY a comma-separated list of 3 tags, lowercase, no extra words.`
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 20
    }
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.warn('Gemini pose tag API error response:', errorText);
      return null;
    }

    const json = await response.json();
    const textResult = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()?.toLowerCase();
    if (!textResult) return null;

    const tags = textResult
      .split(',')
      .map((tag: string) => tag.trim())
      .filter((tag: string) => POSE_TAGS.includes(tag));

    return tags.length > 0 ? tags.slice(0, 3) : null;
  } catch (error) {
    console.error('Failed to run Gemini pose tag suggestion:', error);
    return null;
  }
}
