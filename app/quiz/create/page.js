"use client";

import { useState, useContext, useEffect } from "react";
import { useRouter } from "next/navigation";
import AuthContext from "@/context/AuthContext";

const CreateQuizPage = () => {
  const { user } = useContext(AuthContext);
  const router = useRouter();

  useEffect(() => {
    if (user === null) {
      router.push("/login");
    }
  }, [user, router]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState([
    { question: "", options: ["", "", "", ""], answer: "" },
  ]);
  const [topic, setTopic] = useState("");
  const [generating, setGenerating] = useState(false);
  const [creating, setCreating] = useState(false);

  const handleGenerateQuiz = async () => {
    if (!topic) {
      alert("Please enter a topic to generate the quiz.");
      return;
    }
    setGenerating(true);
    const res = await fetch("/api/generate-quiz", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ topic }),
    });

    if (res.ok) {
      const data = await res.json();
      setTitle(data.quiz.title);
      setDescription(data.quiz.description);
      setQuestions(data.quiz.questions);
    }
    setGenerating(false);
  };

  const handleQuestionChange = (index, field, value) => {
    const newQuestions = [...questions];
    newQuestions[index][field] = value;
    setQuestions(newQuestions);
  };

  const handleOptionChange = (questionIndex, optionIndex, value) => {
    const newQuestions = [...questions];
    newQuestions[questionIndex].options[optionIndex] = value;
    setQuestions(newQuestions);
  };

  const addQuestion = () => {
    setQuestions([
      ...questions,
      { question: "", options: ["", "", "", ""], answer: "" },
    ]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCreating(true);
    for (const q of questions) {
      if (!q.options.includes(q.answer)) {
        alert(
          `The answer for question "${q.question}" is not one of the options.`
        );
        return;
      }
    }

    const token = localStorage.getItem("token");
    if (token) {
      const user = JSON.parse(atob(token.split(".")[1]));
      await fetch("/api/quiz", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          description,
          questions,
          createdBy: user.id,
        }),
      });
      router.push("/");
    }
    setCreating(false);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-lg">
        <h1 className="text-4xl font-extrabold text-center mb-8 text-gray-800">
          Create a New Quiz
        </h1>
        <div className="space-y-4 mb-8 p-6 border-2 border-dashed rounded-lg">
          <h2 className="text-2xl font-bold text-gray-700">
            Generate Quiz with AI
          </h2>
          <div>
            <label
              htmlFor="topic"
              className="block text-lg font-semibold text-gray-700"
            >
              Topic
            </label>
            <input
              type="text"
              id="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-2 block w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-800 placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-lg"
              placeholder="Enter a topic for the quiz"
            />
          </div>
          <button
            type="button"
            onClick={handleGenerateQuiz}
            className="w-full cursor-pointer bg-teal-500 cursor-pointer hover:bg-teal-600 text-white font-bold py-3 px-6 rounded-lg text-lg"
            disabled={generating}
          >
            {generating ? "Generating..." : "Generate Quiz"}
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="title"
              className="block text-lg font-semibold text-gray-700"
            >
              Title
            </label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-2 block w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-800 placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-lg"
              placeholder="Enter quiz title"
            />
          </div>
          <div>
            <label
              htmlFor="description"
              className="block text-lg font-semibold text-gray-700"
            >
              Description
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-2 block w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-800 placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-lg"
              placeholder="Enter quiz description"
            />
          </div>
          {questions.map((q, i) => (
            <div key={i} className="p-6 border-2 border-dashed rounded-lg">
              <h3 className="text-2xl font-bold mb-4 text-gray-700">
                Question {i + 1}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-lg font-semibold text-gray-700">
                    Question
                  </label>
                  <input
                    type="text"
                    value={q.question}
                    onChange={(e) =>
                      handleQuestionChange(i, "question", e.target.value)
                    }
                    className="mt-2 block w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-800 placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-lg"
                    placeholder={`Enter question ${i + 1}`}
                  />
                </div>
                {q.options.map((option, j) => (
                  <div key={j}>
                    <label className="block text-lg font-semibold text-gray-700">
                      Option {j + 1}
                    </label>
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => handleOptionChange(i, j, e.target.value)}
                      className="mt-2 block w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-800 placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-lg"
                      placeholder={`Enter option ${j + 1}`}
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-lg font-semibold text-gray-700">
                    Answer
                  </label>
                  <input
                    type="text"
                    value={q.answer}
                    onChange={(e) =>
                      handleQuestionChange(i, "answer", e.target.value)
                    }
                    className="mt-2 block w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-800 placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-lg"
                    placeholder="Enter the correct answer"
                  />
                </div>
              </div>
            </div>
          ))}
          <div className="flex justify-between items-center">
            <button
              type="button"
              onClick={addQuestion}
              className="bg-gray-200 cursor-pointer hover:bg-gray-300 text-gray-800 font-bold py-3 px-6 rounded-lg text-lg"
            >
              Add Question
            </button>
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-lg text-lg"
              disabled={creating}
            >
              {creating ? "Creating..." : "Create Quiz"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateQuizPage;
