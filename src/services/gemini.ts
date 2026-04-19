import { GoogleGenAI, Modality, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface AnalysisResult {
  summary: string;
  dataShared: {
    what: string;
    type: string;
    where: string;
  }[];
  redFlags: string[];
}

export async function analyzeTC(text: string, language: string = "English"): Promise<AnalysisResult> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the following Terms and Conditions text. Provide the response in ${language}.
      
      Text: ${text}
      
      Focus specifically on:
      1. A concise executive summary provided as a list of clear bullet points.
      2. A list of specific data points shared, their types, and where they are sent/stored.
      3. Any major red flags or unusual clauses.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            dataShared: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  what: { type: Type.STRING },
                  type: { type: Type.STRING },
                  where: { type: Type.STRING },
                },
                required: ["what", "type", "where"],
              },
            },
            redFlags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ["summary", "dataShared", "redFlags"],
        },
      },
    });

    const textResponse = response.text || "";
    const cleanJson = textResponse.replace(/```json\n?|```/g, "").trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Analysis Error:", error);
    throw error;
  }
}

export async function generateSpeech(text: string): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Read this summary clearly: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio data received");
    
    return base64Audio;
  } catch (error) {
    console.error("Speech Error:", error);
    throw error;
  }
}
