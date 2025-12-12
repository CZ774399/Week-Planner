import { GoogleGenAI, Type } from "@google/genai";
import { CalendarEvent, AiParseResult } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Helper to get formatted date string for context
const getTodayDateString = () => new Date().toLocaleDateString('zh-CN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

export const parseNaturalLanguageEvent = async (input: string): Promise<AiParseResult | null> => {
  if (!apiKey) {
    console.warn("API Key missing");
    return null;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Current date context: ${new Date().toISOString()}. Analyze this user input: "${input}". Extract event details.`,
      config: {
        systemInstruction: "You are a scheduling assistant. Extract the event title, start time (24h format HH:mm), and end time (24h format HH:mm). If end time is not specified, assume 1 hour duration. Return JSON.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            startTime: { type: Type.STRING, description: "HH:mm format" },
            endTime: { type: Type.STRING, description: "HH:mm format" },
          },
          required: ["title", "startTime", "endTime"]
        }
      }
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as AiParseResult;
  } catch (error) {
    console.error("Gemini parse error:", error);
    return null;
  }
};

export const analyzeSchedule = async (events: CalendarEvent[]): Promise<string> => {
  if (!apiKey || events.length === 0) return "";

  try {
    const scheduleSummary = events.map(e => `${e.startTime}-${e.endTime}: ${e.title}`).join('\n');
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Here is my schedule for today (${getTodayDateString()}):\n${scheduleSummary}\n\nPlease provide a very brief (max 2 sentences) encouraging summary or productivity tip based on this density.`,
    });

    return response.text || "";
  } catch (error) {
    console.error("Gemini analysis error:", error);
    return "";
  }
};
