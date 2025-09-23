import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function POST(req) {
  const { topic, numQuestions = 5, difficulty = "medium" } = await req.json();

  if (!topic) {
    return NextResponse.json({ error: "Topic is required" }, { status: 400 });
  }

  if (numQuestions < 1 || numQuestions > 20) {
    return NextResponse.json(
      { error: "Number of questions must be between 1 and 20" },
      { status: 400 }
    );
  }

  const validDifficulties = ["easy", "medium", "hard", "expert"];
  if (!validDifficulties.includes(difficulty)) {
    return NextResponse.json(
      { error: "Invalid difficulty level" },
      { status: 400 }
    );
  }

  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  // Create difficulty-specific instructions
  const difficultyInstructions = {
    easy: "Make the questions straightforward and basic, suitable for beginners. Use simple language and focus on fundamental concepts.",
    medium:
      "Create moderately challenging questions that require some knowledge and understanding of the topic.",
    hard: "Generate challenging questions that require deep understanding and critical thinking. Include complex scenarios and advanced concepts.",
    expert:
      "Create very challenging questions for experts in the field. Include advanced concepts, edge cases, and require comprehensive knowledge.",
  };

  const prompt = `Create a quiz with exactly ${numQuestions} questions on the topic "${topic}" with ${difficulty} difficulty level. 

${difficultyInstructions[difficulty]}

For each question, provide exactly 4 options and one correct answer. Make sure the correct answer is always one of the 4 options provided.

Return the quiz in JSON format with the following structure:
{
  "title": "Quiz Title (should be engaging and related to the topic)",
  "description": "Quiz Description (brief description mentioning the difficulty level and number of questions)",
  "questions": [
    {
      "question": "Question text",
      "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
      "answer": "Correct Answer (must match exactly one of the options)"
    }
  ]
}

Important: Ensure the response is valid JSON only, without any markdown formatting or additional text.`;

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
