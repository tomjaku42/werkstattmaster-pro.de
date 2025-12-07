import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY || '' });
const modelId = 'gemini-2.5-flash';

export const optimizeOrderDescription = async (roughText: string): Promise<string> => {
  if (!import.meta.env.VITE_GEMINI_API_KEY) return roughText;
  
  try {
    const prompt = `
      Du bist ein professioneller Kfz-Meister. Optimiere die folgende, stichpunktartige oder umgangssprachliche Fehlerbeschreibung für einen offiziellen Werkstattauftrag.
      Halte es präzise, sachlich und professionell (Deutsch).
      
      Eingabe: "${roughText}"
      
      Ausgabe (nur der Text):
    `;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
    });

    return response.text?.trim() || roughText;
  } catch (error) {
    console.error("Gemini optimization failed:", error);
    return roughText;
  }
};

export const suggestRepairAction = async (vehicle: string, problem: string): Promise<string> => {
  if (!import.meta.env.VITE_GEMINI_API_KEY) return "Manuelle Diagnose erforderlich.";

  try {
    const prompt = `
      Fahrzeug: ${vehicle}
      Problem: ${problem}
      
      Schlage kurz 3 wahrscheinliche Reparaturschritte oder zu prüfende Teile vor.
    `;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
    });

    return response.text?.trim() || "Keine Vorschläge verfügbar.";
  } catch (error) {
    console.error("Gemini suggestion failed:", error);
    return "Dienst nicht verfügbar.";
  }
};

export interface SuggestedItem {
  description: string;
  type: 'labor' | 'part';
  quantity: number;
}

export const suggestWorkItems = async (vehicle: string, description: string): Promise<SuggestedItem[]> => {
  if (!import.meta.env.VITE_GEMINI_API_KEY) return [];

  try {
    const prompt = `
      Du bist ein Kfz-Meister. Erstelle eine Liste von Arbeitspositionen und Ersatzteilen für folgenden Auftrag.
      Fahrzeug: ${vehicle}
      Auftrag: ${description}
      
      Erzeuge sinnvolle Standardmengen (z.B. 4 Liter Öl, 1 Filter, 1.5 Stunden Arbeit).
    `;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              description: { type: Type.STRING, description: "Kurze Beschreibung der Position (Teil oder Tätigkeit)" },
              type: { type: Type.STRING, enum: ["labor", "part"], description: "Typ: labor für Arbeitszeit, part für Material" },
              quantity: { type: Type.NUMBER, description: "Menge oder Stunden" }
            },
            required: ["description", "type", "quantity"]
          }
        }
      }
    });

    if (response.text) {
        return JSON.parse(response.text) as SuggestedItem[];
    }
    return [];

  } catch (error) {
    console.error("Gemini work item suggestion failed:", error);
    return [];
  }
};
