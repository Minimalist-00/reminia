import { GoogleGenAI, Type, Schema } from "@google/genai";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function testModel(modelName: string) {
  const start = Date.now();
  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: "Hello, what is your name?",
    });
    console.log(`${modelName}: ${Date.now() - start}ms`);
  } catch (error: any) {
    console.log(`${modelName} ERROR: ${error.message}`);
  }
}

async function main() {
  await testModel("gemini-2.5-flash");
  await testModel("gemini-2.5-flash-lite");
  await testModel("gemini-3.1-flash-lite");
  await testModel("gemini-flash-lite-latest");
}

main();
