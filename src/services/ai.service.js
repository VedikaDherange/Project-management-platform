import { GoogleGenAI } from "@google/genai";
import { ApiError } from "../utils/api-error.js";

let client;
//created lazily so the server starts (and everything else works) without a Gemini key
const getClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new ApiError(503, "AI subtask generation is not configured (GEMINI_API_KEY is missing)");
  }
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
};

//model output sometimes comes wrapped in ```json fences
const parseJson = (text = "") => {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(cleaned);
};

export const generateAISubtasks = async (title, description) => {
  const ai = getClient();

  const prompt = `
Generate 4 to 6 subtasks for this task.

Title: ${title}
Description: ${description || "none"}

Return only JSON like this:
{
  "subtasks": [
    { "title": "subtask 1" },
    { "title": "subtask 2" }
  ]
}
`;

  let response;
  try {
    response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.6-flash",
      contents: prompt
    });
  } catch (error) {
    console.error("Gemini request failed:", error?.message);
    throw new ApiError(502, "AI service request failed");
  }

  try {
    const parsed = parseJson(response.text);
    const subtasks = (parsed.subtasks || [])
      .map((item) => ({ title: String(item?.title || "").trim().slice(0, 200) }))
      .filter((item) => item.title);
    if (!subtasks.length) throw new Error("empty");
    return { subtasks };
  } catch {
    throw new ApiError(502, "AI service returned an unusable response");
  }
};
