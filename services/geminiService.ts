import { GoogleGenAI, Type } from "@google/genai";
import { Question, QuestionBatch } from '../types';
import { QUESTIONS_PER_DIFFICULTY } from "../constants";

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const questionSchema = {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING },
      options: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      correctAnswer: { type: Type.STRING },
      explanation: { type: Type.STRING },
    },
    required: ['question', 'options', 'correctAnswer', 'explanation'],
};

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    easy: {
      type: Type.ARRAY,
      description: `An array of ${QUESTIONS_PER_DIFFICULTY} easy multiple-choice questions.`,
      items: questionSchema,
    },
    medium: {
        type: Type.ARRAY,
        description: `An array of ${QUESTIONS_PER_DIFFICULTY} medium difficulty multiple-choice questions.`,
        items: questionSchema,
    },
    hard: {
        type: Type.ARRAY,
        description: `An array of ${QUESTIONS_PER_DIFFICULTY} hard multiple-choice questions.`,
        items: questionSchema,
    },
  },
  required: ['easy', 'medium', 'hard'],
};

export const generateQuestionBatch = async (
  fileContent: string
): Promise<QuestionBatch> => {
  try {
    const prompt = `
      Based on the following document content, generate a batch of unique multiple-choice questions.
      The questions should test understanding of the provided text.
      Generate exactly ${QUESTIONS_PER_DIFFICULTY} easy, ${QUESTIONS_PER_DIFFICULTY} medium, and ${QUESTIONS_PER_DIFFICULTY} hard questions.
      Each question must have exactly 4 options, one of which is correct.
      Provide a brief explanation for each correct answer.

      Document Content:
      ---
      ${fileContent.substring(0, 30000)} 
      ---
    `;
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.7,
      },
    });

    const jsonString = response.text.trim();
    const parsed = JSON.parse(jsonString) as QuestionBatch;

    // Basic validation
    if (!parsed.easy || !parsed.medium || !parsed.hard || parsed.easy.length < 1 || parsed.medium.length < 1 || parsed.hard.length < 1) {
        throw new Error("API returned an invalid question batch structure.");
    }
    
    return parsed;

  } catch (error) {
    console.error("Error generating question batch:", error);
    // Fallback question batch in case of API error
    const fallbackQuestion: Question = {
      question: "The API call failed. What is 2 + 2 as a fallback?",
      options: ["3", "4", "5", "6"],
      correctAnswer: "4",
      explanation: "This is a basic arithmetic operation. 2 + 2 equals 4.",
    };
    return {
      easy: Array(QUESTIONS_PER_DIFFICULTY).fill(fallbackQuestion),
      medium: Array(QUESTIONS_PER_DIFFICULTY).fill(fallbackQuestion),
      hard: Array(QUESTIONS_PER_DIFFICULTY).fill(fallbackQuestion),
    };
  }
};
