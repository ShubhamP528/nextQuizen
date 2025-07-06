import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function POST(req) {
  const { topic } = await req.json();

  if (!topic) {
    return NextResponse.json({ error: "Topic is required" }, { status: 400 });
  }

  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = `Create a quiz with 5 questions on the topic "${topic}". For each question, provide 4 options and one correct answer. Return the quiz in JSON format with the following structure: { "title": "Quiz Title", "description": "Quiz Description", "questions": [ { "question": "Question text", "options": ["Option 1", "Option 2", "Option 3", "Option 4"], "answer": "Correct Answer" } ] }`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let text = await response.text();

    // Clean the text by removing markdown code blocks and any leading/trailing whitespace
    text = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const quiz = JSON.parse(text);
    return NextResponse.json({ quiz }, { status: 200 });
  } catch (error) {
    console.error("Error generating quiz:", error);
    return NextResponse.json(
      { error: "Failed to generate quiz" },
      { status: 500 }
    );
  }
}
