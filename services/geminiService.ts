import { GoogleGenAI, Type, Modality } from "@google/genai";
import { FrameData, VideoAnalysis } from "../types";

// Helper to validate/get API key
const getApiKey = (): string => {
  const key = process.env.API_KEY;
  if (!key) {
    throw new Error("API Key not found in environment variables");
  }
  return key;
};

export const analyzeVideoContent = async (frames: FrameData[]): Promise<VideoAnalysis> => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  
  // Construct the parts from frames
  const frameParts = frames.map(f => ({
    inlineData: {
      mimeType: 'image/jpeg',
      data: f.data
    }
  }));

  const prompt = `
    Analyze this sequence of video frames. 
    1. Summarize what is happening.
    2. Describe the mood/atmosphere.
    3. Suggest a specific genre and style of music that would fit this video perfectly.
    4. List specific sound effects that should be present (e.g., footsteps, rain, laughter).
    5. Write a short, creative "Narrative Script" that a voice actor could read to enhance the video. This script should reflect the mood - it could be a poetic description, an energetic announcer, or a calm narrator.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          ...frameParts,
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            mood: { type: Type.STRING },
            suggestedMusic: { type: Type.STRING },
            soundEffects: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            },
            narrativeScript: { type: Type.STRING }
          },
          required: ["summary", "mood", "suggestedMusic", "soundEffects", "narrativeScript"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");
    
    return JSON.parse(text) as VideoAnalysis;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};

export const generateAudioFromScript = async (script: string, mood: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: script }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { 
              // Select voice based on mood (simple heuristic)
              voiceName: mood.toLowerCase().includes('energetic') || mood.toLowerCase().includes('happy') ? 'Puck' : 
                         mood.toLowerCase().includes('dark') || mood.toLowerCase().includes('serious') ? 'Fenrir' : 'Kore'
            },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio generated");

    return base64Audio;
  } catch (error) {
    console.error("Gemini Audio Generation Error:", error);
    throw error;
  }
};

// Helper for converting Raw PCM (Gemini output) to AudioBuffer
export const convertPCMToAudioBuffer = (
  base64String: string, 
  audioContext: AudioContext,
  sampleRate: number = 24000
): AudioBuffer => {
  const binaryString = atob(base64String);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  // Create Int16Array from the buffer (PCM data is 16-bit)
  const int16Array = new Int16Array(bytes.buffer);
  
  // Create AudioBuffer
  const buffer = audioContext.createBuffer(1, int16Array.length, sampleRate);
  const channelData = buffer.getChannelData(0);
  
  // Convert Int16 to Float32
  for (let i = 0; i < int16Array.length; i++) {
    channelData[i] = int16Array[i] / 32768.0;
  }
  
  return buffer;
};