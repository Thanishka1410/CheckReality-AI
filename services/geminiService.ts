import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { DetectionResult, RiskLevel } from "../types";

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

/**
 * Robust retry wrapper with exponential backoff specifically for 429/Resource Exhausted.
 */
async function callWithRetry<T>(fn: () => Promise<T>, retries = 3, backoff = 2000): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    const isRateLimit = error?.message?.includes('429') || 
                        error?.status === 429 || 
                        error?.message?.includes('RESOURCE_EXHAUSTED') ||
                        error?.message?.includes('quota');
                        
    if (retries > 0 && isRateLimit) {
      console.warn(`[CheckReality] Quota limit encountered. Retrying in ${backoff}ms... (${retries} attempts left)`);
      await delay(backoff);
      return callWithRetry(fn, retries - 1, backoff * 2);
    }
    throw error;
  }
}

export const analyzeContent = async (
  file: File | string,
  fileType: string,
  fileName: string = "Manual Text Input"
): Promise<DetectionResult> => {
  // Use direct literal for Vite's 'define' replacement
  const apiKey = (process.env.API_KEY || "").trim();
  
  // Detection for placeholder keys
  const isPlaceholder = !apiKey || 
                       apiKey.toLowerCase().includes('your_') || 
                       apiKey.toLowerCase().includes('placeholder') ||
                       apiKey.length < 10;

  if (isPlaceholder) {
    throw new Error(`CONFIGURATION ERROR: Your Gemini API Key is missing or invalid in .env. 
    1. Check your .env file in the root directory.
    2. Ensure it has: VITE_API_KEY=AIza... (your real key)
    3. RESTART your terminal with 'npm run dev'.`);
  }

  // Debug log (Safe)
  console.log(`[CheckReality] Initializing Scan. Key Status: LOADED (${apiKey.substring(0, 4)}...${apiKey.substring(apiKey.length - 4)})`);

  const ai = new GoogleGenAI({ apiKey });
  const modelName = 'gemini-2.5-flash';

  let part;
  if (typeof file === 'string') {
    part = { text: file };
  } else {
    const base64Data = await fileToBase64(file);
    part = { inlineData: { data: base64Data, mimeType: fileType } };
  }
  
  const prompt = `
    Act as an AI Forensic Analyst. Analyze this content for signs of synthetic generation.
    Provide a professional verdict in JSON format.
    {
      "probability": number (0-100),
      "category": "Highly Likely AI" | "Possibly AI" | "Likely Human",
      "explanation": "Brief technical reasoning",
      "risk": "low" | "medium" | "high"
    }
  `;

  try {
    const response = await callWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
      model: modelName,
      contents: {
        parts: [
          part,
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            probability: { type: Type.NUMBER },
            category: { type: Type.STRING },
            explanation: { type: Type.STRING },
            risk: { type: Type.STRING }
          },
          required: ["probability", "category", "explanation", "risk"]
        }
      }
    }));

    const responseText = response.text || '{}';
    const data = JSON.parse(responseText.trim());

    return {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      fileName: fileName,
      fileType: fileType,
      probability: data.probability ?? 0,
      category: data.category || 'Inconclusive',
      explanation: data.explanation || 'Scan complete.',
      risk: (data.risk as RiskLevel) || 'low'
    };
  } catch (error: any) {
    console.error("[CheckReality] Forensic Engine Error:", error);
    
    const errorMsg = error?.message || "";
    
    if (errorMsg.includes('400') || errorMsg.includes('API key not valid')) {
       throw new Error(`AUTH FAILED: The API key provided was rejected by Google. 
       Check your .env and restart the dev server.`);
    }
    
    throw new Error("SCAN ERROR: " + (error?.message || "Internal forensic error."));
  }
};

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = (error) => reject(error);
  });
};
