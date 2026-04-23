import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function extractTableFromImage(base64Image: string, mimeType: string): Promise<string[][]> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        inlineData: {
          data: base64Image,
          mimeType: mimeType,
        },
      },
      {
        text: "You are an expert data extraction assistant. Extract all tabular data from the provided image with high accuracy. Return the data as a 2D array of strings, where the first array contains the column headers, and the subsequent arrays contain the row data. Preserve the exact text and formatting as much as possible. If there are merged cells, duplicate the value or leave it empty as appropriate to maintain the grid structure. Do not include any other text.",
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING,
          },
        },
      },
    },
  });

  const text = response.text;
  if (!text) {
      throw new Error("No text returned from Gemini");
  }
  
  try {
      return JSON.parse(text);
  } catch (e) {
      console.error("Failed to parse JSON:", text);
      throw new Error("Failed to parse the extracted data.");
  }
}
