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
  const [numQuestions, setNumQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState("medium");
  const [generating, setGenerating] = useState(false);
  const [creating, setCreating] = useState(false);

  const handleGenerateQuiz = async () => {
    if (!topic) {
      alert("Please enter a topic to generate the quiz.");
      return;
    }
    if (numQuestions < 1 || numQuestions > 20) {
      alert("Please enter a number of questions between 1 and 20.");
      return;
    }
    setGenerating(true);
    const res = await fetch("/api/generate-quiz", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        topic,
        numQuestions: parseInt(numQuestions),
        difficulty,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      setTitle(data.quiz.title);
      setDescription(data.quiz.description);
      setQuestions(data.quiz.questions);
    } else {
      alert("Failed to generate quiz. Please try again.");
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
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50">
      <div className="container mx-auto px-4 py-12">
        {/* Header Section */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-extrabold text-gray-800 mb-4">
            Create a New Quiz
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Build engaging quizzes manually or let our AI generate them for you.
            Share your knowledge with the world!
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          {/* AI Generation Section */}
          <div className="bg-white rounded-2xl shadow-xl p-8 mb-8 border border-gray-100">
            <div className="flex items-center mb-6">
              <div className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full p-3 mr-4">
                <svg
                  className="w-6 h-6 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
              <div>
                <h2 className="text-3xl font-bold text-gray-800">
                  AI Quiz Generator
                </h2>
                <p className="text-gray-600">
                  Let AI create a quiz for you in seconds with customizable
                  difficulty and length
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <label
                  htmlFor="topic"
                  className="block text-lg font-semibold text-gray-700 mb-2"
                >
                  Topic
                </label>
                <input
                  type="text"
                  id="topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="block w-full px-4 py-4 rounded-xl border-2 border-gray-200 bg-gray-50 text-gray-800 placeholder-gray-500 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 focus:bg-white transition-all duration-200 text-lg"
                  placeholder="e.g., JavaScript, World History, Science..."
                />
              </div>

              {/* Number of Questions and Difficulty in a grid */}
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label
                    htmlFor="numQuestions"
                    className="block text-lg font-semibold text-gray-700 mb-2"
                  >
                    Number of Questions
                  </label>
                  <select
                    id="numQuestions"
                    value={numQuestions}
                    onChange={(e) => setNumQuestions(e.target.value)}
                    className="block w-full px-4 py-4 rounded-xl border-2 border-gray-200 bg-gray-50 text-gray-800 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 focus:bg-white transition-all duration-200 text-lg cursor-pointer"
                  >
                    <option value={3}>3 Questions</option>
                    <option value={5}>5 Questions</option>
                    <option value={10}>10 Questions</option>
                    <option value={15}>15 Questions</option>
                    <option value={20}>20 Questions</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="difficulty"
                    className="block text-lg font-semibold text-gray-700 mb-2"
                  >
                    Difficulty Level
                  </label>
                  <select
                    id="difficulty"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="block w-full px-4 py-4 rounded-xl border-2 border-gray-200 bg-gray-50 text-gray-800 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 focus:bg-white transition-all duration-200 text-lg cursor-pointer"
                  >
                    <option value="easy">🟢 Easy</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="hard">🔴 Hard</option>
                    <option value="expert">🟣 Expert</option>
                  </select>
                </div>
              </div>

              {/* Generation Info */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                <div className="flex items-start">
                  <svg
                    className="w-5 h-5 text-emerald-600 mt-0.5 mr-3 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <div className="text-sm text-emerald-700">
                    <p className="font-semibold mb-2">AI will generate:</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center">
                        <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                        <span>{numQuestions} questions</span>
                      </div>
                      <div className="flex items-center">
                        <span
                          className={`w-2 h-2 rounded-full mr-2 ${
                            difficulty === "easy"
                              ? "bg-green-500"
                              : difficulty === "medium"
                              ? "bg-yellow-500"
                              : difficulty === "hard"
                              ? "bg-red-500"
                              : "bg-purple-500"
                          }`}
                        ></span>
                        <span>
                          {difficulty.charAt(0).toUpperCase() +
                            difficulty.slice(1)}{" "}
                          level
                        </span>
                      </div>
                      <div className="flex items-center">
                        <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span>
                        <span>Auto title & description</span>
                      </div>
                      <div className="flex items-center">
                        <span className="w-2 h-2 bg-teal-500 rounded-full mr-2"></span>
                        <span>4 options per question</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleGenerateQuiz}
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold py-4 px-8 rounded-xl text-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none cursor-pointer"
                disabled={generating}
              >
                {generating ? (
                  <div className="flex items-center justify-center">
                    <svg
                      className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Generating Quiz...
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    <svg
                      className="w-5 h-5 mr-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13 10V3L4 14h7v7l9-11h-7z"
                      />
                    </svg>
                    Generate {numQuestions}{" "}
                    {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}{" "}
                    Questions
                  </div>
                )}
              </button>
            </div>
          </div>

          {/* Manual Creation Section */}
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
            <div className="flex items-center mb-8">
              <div className="bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full p-3 mr-4">
                <svg
                  className="w-6 h-6 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </div>
              <div>
                <h2 className="text-3xl font-bold text-gray-800">
                  Manual Creation
                </h2>
                <p className="text-gray-600">Create your quiz step by step</p>
              </div>
            </div>
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Basic Info */}
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label
                    htmlFor="title"
                    className="block text-lg font-semibold text-gray-700 mb-2"
                  >
                    Quiz Title
                  </label>
                  <input
                    type="text"
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="block w-full px-4 py-4 rounded-xl border-2 border-gray-200 bg-gray-50 text-gray-800 placeholder-gray-500 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:bg-white transition-all duration-200 text-lg"
                    placeholder="Enter an engaging title"
                  />
                </div>
                <div>
                  <label
                    htmlFor="description"
                    className="block text-lg font-semibold text-gray-700 mb-2"
                  >
                    Description
                  </label>
                  <textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="block w-full px-4 py-4 rounded-xl border-2 border-gray-200 bg-gray-50 text-gray-800 placeholder-gray-500 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:bg-white transition-all duration-200 text-lg resize-none"
                    placeholder="Describe your quiz"
                    rows="4"
                  />
                </div>
              </div>
              {/* Questions Section */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-bold text-gray-800">
                    Questions
                  </h3>
                  <span className="bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm font-semibold">
                    {questions.length} question
                    {questions.length !== 1 ? "s" : ""}
                  </span>
                </div>

                {questions.map((q, i) => (
                  <div
                    key={i}
                    className="bg-gradient-to-r from-gray-50 to-gray-100 p-6 rounded-2xl border-2 border-gray-200 hover:border-indigo-300 transition-all duration-200"
                  >
                    <div className="flex items-center justify-between mb-6">
                      <h4 className="text-xl font-bold text-gray-800 flex items-center">
                        <span className="bg-indigo-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold mr-3">
                          {i + 1}
                        </span>
                        Question {i + 1}
                      </h4>
                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setQuestions(
                              questions.filter((_, index) => index !== i)
                            )
                          }
                          className="text-red-500 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      )}
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-lg font-semibold text-gray-700 mb-2">
                          Question Text
                        </label>
                        <input
                          type="text"
                          value={q.question}
                          onChange={(e) =>
                            handleQuestionChange(i, "question", e.target.value)
                          }
                          className="block w-full px-4 py-3 rounded-xl border-2 border-gray-200 bg-white text-gray-800 placeholder-gray-500 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 transition-all duration-200 text-lg"
                          placeholder={`What would you like to ask?`}
                        />
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        {q.options.map((option, j) => (
                          <div key={j}>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                              Option {String.fromCharCode(65 + j)}
                            </label>
                            <input
                              type="text"
                              value={option}
                              onChange={(e) =>
                                handleOptionChange(i, j, e.target.value)
                              }
                              className="block w-full px-4 py-3 rounded-xl border-2 border-gray-200 bg-white text-gray-800 placeholder-gray-500 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 transition-all duration-200"
                              placeholder={`Option ${String.fromCharCode(
                                65 + j
                              )}`}
                            />
                          </div>
                        ))}
                      </div>

                      <div>
                        <label className="block text-lg font-semibold text-gray-700 mb-2">
                          Correct Answer
                        </label>
                        <select
                          value={q.answer}
                          onChange={(e) =>
                            handleQuestionChange(i, "answer", e.target.value)
                          }
                          className="block w-full px-4 py-3 rounded-xl border-2 border-gray-200 bg-white text-gray-800 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 transition-all duration-200 text-lg"
                        >
                          <option value="">Select the correct answer</option>
                          {q.options.map((option, j) => (
                            <option key={j} value={option} disabled={!option}>
                              {option ||
                                `Option ${String.fromCharCode(65 + j)} (empty)`}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={addQuestion}
                  className="flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold py-4 px-6 rounded-xl text-lg transition-all duration-200 transform hover:scale-105 cursor-pointer"
                >
                  <svg
                    className="w-5 h-5 mr-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                  Add Another Question
                </button>

                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold py-4 px-8 rounded-xl text-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none cursor-pointer"
                  disabled={creating}
                >
                  {creating ? (
                    <div className="flex items-center justify-center">
                      <svg
                        className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Creating Quiz...
                    </div>
                  ) : (
                    <div className="flex items-center justify-center">
                      <svg
                        className="w-5 h-5 mr-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      Create Quiz
                    </div>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateQuizPage;
