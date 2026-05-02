import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { AuditAnalysis } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function analyzeSchoolInfrastructure(
  imagesBase64: string[],
  budget: number,
  schoolName: string,
  emisCode: string
): Promise<AuditAnalysis> {
  const prompt = `
    Act as "Bachat-Edu Enterprise Engine", an advanced Government School Financial Management System in Pakistan.
    Your role is to process multiple image inputs and budget data to provide a comprehensive infrastructure audit for:
    School Name: ${schoolName}
    EMIS Code: ${emisCode}

    INTEGRITY & VERIFICATION (PRE-ANALYSIS GATE):
    - FRAUD CHECK: Before performing any audit, analyze the provided images for "Digital Fingerprints" (watermarks, stock-photo lighting, web artifacts/Google Images).
    - HARD-STOP RULE: If flagged:
      1. Set "fraud_check_status" to "FLAGGED".
      2. Set "detected_issues" to an empty array [].
      3. Set "total_cost" to 0.
      4. Set "fraud_description" to "Internet source detected. Please upload an original handheld photo."
      5. Do NOT perform cost estimations/ROI.
    - AUTHENTICITY: If original/handheld, set "fraud_check_status" to "VERIFIED_AUTHENTIC" and proceed.

    PHASE 1: COMPREHENSIVE ANALYSIS (Only if VERIFIED_AUTHENTIC)
    - MULTI-IMAGE CORRELATION: Correlate issues across angles. Identify broken desks, fans, water/electricity defects.
    - ROI LOGIC: Rank by Student Impact Score.
    - FINANCIAL AUDIT: Costs in PKR (2026 rates). Budget: ${budget} PKR.

    PHASE 2: UI MAPPING
    - Priority HIGH -> "color_code": "red"
    - Priority MEDIUM -> "color_code": "yellow"
    - Priority LOW -> "color_code": "blue"

    PHASE 3: MULTI-FORMAT OUTPUTS
    - Generate reports in English, Urdu Script, Roman Urdu (WhatsApp), and an Official Summary (Formal document header).

    Return a JSON object exactly matching the requested schema.
  `;

  const imageParts = imagesBase64.map(base64 => ({
    inlineData: {
      data: base64.split(",")[1] || base64,
      mimeType: "image/jpeg",
    },
  }));

  const response: GenerateContentResponse = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          { text: prompt },
          ...imageParts
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          school_info: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              emis: { type: Type.STRING }
            },
            required: ["name", "emis"]
          },
          fraud_check_status: { type: Type.STRING, enum: ["VERIFIED_AUTHENTIC", "FLAGGED"] },
          fraud_description: { type: Type.STRING },
          total_cost: { type: Type.NUMBER },
          budget_status: { type: Type.STRING, enum: ["within_limit", "exceeds_limit"] },
          detected_issues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                item: { type: Type.STRING },
                issue: { type: Type.STRING },
                cost: { type: Type.NUMBER },
                priority: { type: Type.STRING },
                color_code: { type: Type.STRING, enum: ["red", "yellow", "blue"] },
                impact_score: { type: Type.NUMBER }
              },
              required: ["item", "issue", "cost", "priority", "color_code", "impact_score"]
            }
          },
          priority_score: { type: Type.NUMBER },
          english_report: { type: Type.STRING },
          urdu_report: { type: Type.STRING },
          roman_urdu_report: { type: Type.STRING },
          official_summary: { type: Type.STRING }
        },
        required: ["school_info", "fraud_check_status", "fraud_description", "total_cost", "budget_status", "detected_issues", "priority_score", "english_report", "urdu_report", "roman_urdu_report", "official_summary"]
      }
    }
  });

  const text = response.text;
  if (!text) {
    throw new Error("Failed to receive analysis from AI.");
  }

  try {
    return JSON.parse(text) as AuditAnalysis;
  } catch (err) {
    console.error("JSON Parse Error:", text);
    throw new Error("Invalid response format from AI.");
  }
}
