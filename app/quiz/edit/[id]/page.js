"use client";

import { useEffect, useState, useContext } from "react";
import { useRouter, useParams } from "next/navigation";
import Head from "next/head";
import AuthContext from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import Loading from "@/components/Loading";
import { FaTrash } from "react-icons/fa";

const EditQuizPage = () => {
  const { user, loading: authLoading } = useContext(AuthContext);
  const { success, error } = useToast();
  const router = useRouter();
  const params = useParams();
  const { id } = params;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState([]);
  const [isPublic, setIsPublic] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (title) {
      document.title = `Edit "${title}" | QuizApp`;
    } else {
      document.title = "Edit Quiz | QuizApp";
    }
  }, [title]);

  useEffect(() => {
    if (!authLoading) {
      if (user === null) {
        router.push("/login");
      } else if (id) {
        const fetchQuiz = async () => {
          try {
            const res = await fetch(`/api/quiz/${id}`);
            const data = await res.json();

            if (res.ok) {
              setTitle(data.quiz.title);
              setDescription(data.quiz.description);
              setQuestions(data.quiz.questions);
              setIsPublic(
                data.quiz.isPublic !== undefined ? data.quiz.isPublic : true
              );
            } else {
              error(data.message || "Failed to load quiz");
              router.push("/profile");
            }
          } catch (err) {
            console.error("Error fetching quiz:", err);
            error("Network error. Please check your connection.");
            router.push("/profile");
          } finally {
            setLoading(false);
          }
        };
        fetchQuiz();
      }
    }
  }, [user, authLoading, router, id, error]);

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

  const deleteQuestion = (index) => {
    const newQuestions = questions.filter((_, i) => i !== index);
    setQuestions(newQuestions);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!title.trim()) {
      error("Please enter a quiz title");
      return;
    }

    if (!description.trim()) {
      error("Please enter a quiz description");
      return;
    }

    if (questions.length === 0) {
      error("Please add at least one question");
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];

      if (!q.question.trim()) {
        error(`Please enter text for question ${i + 1}`);
        return;
      }

      const emptyOptions = q.options.filter((option) => !option.trim());
      if (emptyOptions.length > 0) {
        error(`Please fill in all options for question ${i + 1}`);
        return;
      }

      if (!q.answer || !q.options.includes(q.answer)) {
        error(`Please select a valid answer for question ${i + 1}`);
        return;
      }
    }

    setSaving(true);

    try {
      const response = await fetch(`/api/quiz/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          questions: questions.map((q) => ({
            ...q,
            question: q.question.trim(),
            options: q.options.map((opt) => opt.trim()),
          })),
          isPublic: isPublic,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        success("Quiz updated successfully!");
        router.push("/profile");
      } else {
        error(data.message || "Failed to save quiz. Please try again.");
      }
    } catch (err) {
      console.error("Quiz update error:", err);
      error("Network error. Please check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return <Loading />;
  }

  return (
    <>
      <Head>
        <title>
          {title
            ? `Edit "${title}" - QuizApp | Quiz Editor`
            : "Edit Quiz - QuizApp"}
        </title>
        <meta
          name="description"
          content={
            title
              ? `Edit and update your "${title}" quiz on QuizApp. Modify questions, answers, and settings.`
              : "Edit your quiz on QuizApp. Update questions, answers, and quiz settings."
          }
        />
        <meta
          name="keywords"
          content="edit quiz, quiz editor, update quiz, modify quiz, quiz management, quiz settings"
        />
        <meta
          property="og:title"
          content={title ? `Edit "${title}" - QuizApp` : "Edit Quiz - QuizApp"}
        />
        <meta
          property="og:description"
          content={
            title
              ? `Edit and update your "${title}" quiz on QuizApp.`
              : "Edit your quiz on QuizApp."
          }
        />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white py-6 sm:py-8">
          <div className="px-4 sm:px-6">
            <div className="text-center">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold mb-2">
                ✏️ Edit Quiz
              </h1>
              <p className="text-base sm:text-lg text-indigo-100">
                Update your quiz content and make it even better
              </p>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="px-4 sm:px-6 py-6 sm:py-8">
          <div className="max-w-4xl mx-auto">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Quiz Info Card */}
              <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 border border-gray-100">
                <div className="flex items-center mb-6">
                  <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center mr-4">
                    <span className="text-white text-xl font-bold">📝</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-800">
                    Quiz Information
                  </h2>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                        className="w-full px-4 py-4 rounded-xl border-2 border-gray-200 bg-gray-50 text-gray-800 placeholder-gray-500 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:bg-white transition-all duration-200 text-base sm:text-lg"
                        placeholder="Enter an engaging quiz title..."
                        required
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
                        rows="4"
                        className="w-full px-4 py-4 rounded-xl border-2 border-gray-200 bg-gray-50 text-gray-800 placeholder-gray-500 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:bg-white transition-all duration-200 text-base sm:text-lg resize-none"
                        placeholder="Describe what this quiz is about..."
                        required
                      />
                    </div>
                  </div>

                  {/* Privacy Setting */}
                  <div>
                    <label className="block text-lg font-semibold text-gray-700 mb-4">
                      Quiz Privacy
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div
                        className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                          isPublic
                            ? "border-indigo-500 bg-indigo-50"
                            : "border-gray-200 bg-gray-50 hover:border-gray-300"
                        }`}
                        onClick={() => setIsPublic(true)}
                      >
                        <div className="flex items-center">
                          <div
                            className={`w-5 h-5 rounded-full border-2 mr-3 flex items-center justify-center ${
                              isPublic
                                ? "border-indigo-500 bg-indigo-500"
                                : "border-gray-300"
                            }`}
                          >
                            {isPublic && (
                              <div className="w-2 h-2 bg-white rounded-full"></div>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center">
                              <span className="text-lg mr-2">🌍</span>
                              <h3 className="font-semibold text-gray-800">
                                Public Quiz
                              </h3>
                            </div>
                            <p className="text-sm text-gray-600 mt-1">
                              Anyone can find and play this quiz
                            </p>
                          </div>
                        </div>
                      </div>

                      <div
                        className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                          !isPublic
                            ? "border-indigo-500 bg-indigo-50"
                            : "border-gray-200 bg-gray-50 hover:border-gray-300"
                        }`}
                        onClick={() => setIsPublic(false)}
                      >
                        <div className="flex items-center">
                          <div
                            className={`w-5 h-5 rounded-full border-2 mr-3 flex items-center justify-center ${
                              !isPublic
                                ? "border-indigo-500 bg-indigo-500"
                                : "border-gray-300"
                            }`}
                          >
                            {!isPublic && (
                              <div className="w-2 h-2 bg-white rounded-full"></div>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center">
                              <span className="text-lg mr-2">🔒</span>
                              <h3 className="font-semibold text-gray-800">
                                Private Quiz
                              </h3>
                            </div>
                            <p className="text-sm text-gray-600 mt-1">
                              Only you can access this quiz
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Questions Section */}
              <div className="space-y-4 sm:space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 flex items-center">
                    <span className="mr-2 sm:mr-3">❓</span>
                    Questions ({questions.length})
                  </h2>
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="bg-gradient-to-r cursor-pointer from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-semibold py-3 px-4 sm:px-6 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200 flex items-center justify-center text-sm sm:text-base w-full sm:w-auto"
                  >
                    <span className="mr-2">➕</span>
                    <span className="hidden sm:inline">Add Question</span>
                    <span className="sm:hidden">Add Question</span>
                  </button>
                </div>

                {questions.map((q, i) => (
                  <div
                    key={i}
                    className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden"
                  >
                    {/* Question Header */}
                    <div className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white p-4 sm:p-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg sm:text-xl lg:text-2xl font-bold flex items-center">
                          <span className="w-7 h-7 sm:w-8 sm:h-8 bg-white bg-opacity-20 rounded-lg flex items-center justify-center mr-2 sm:mr-3 text-sm sm:text-base">
                            {i + 1}
                          </span>
                          <span className="hidden sm:inline">
                            Question {i + 1}
                          </span>
                          <span className="sm:hidden">Q{i + 1}</span>
                        </h3>
                        <button
                          type="button"
                          onClick={() => deleteQuestion(i)}
                          className="text-white cursor-pointer hover:text-red-200 transition-colors duration-200 p-2 hover:bg-white hover:bg-opacity-10 rounded-lg"
                          title="Delete Question"
                        >
                          <FaTrash className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                      </div>
                    </div>

                    {/* Question Content */}
                    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
                      <div>
                        <label className="block text-base sm:text-lg font-semibold text-gray-700 mb-2">
                          Question Text
                        </label>
                        <textarea
                          value={q.question}
                          onChange={(e) =>
                            handleQuestionChange(i, "question", e.target.value)
                          }
                          rows="3"
                          className="w-full px-4 py-3 sm:py-4 rounded-xl border-2 border-gray-200 bg-gray-50 text-gray-800 placeholder-gray-500 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:bg-white transition-all duration-200 text-base sm:text-lg resize-none"
                          placeholder={`Enter your question here...`}
                          required
                        />
                      </div>

                      {/* Options Grid */}
                      <div>
                        <label className="block text-base sm:text-lg font-semibold text-gray-700 mb-3 sm:mb-4">
                          Answer Options
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                          {q.options.map((option, j) => (
                            <div key={j} className="relative">
                              <label className="block text-sm font-medium text-gray-600 mb-2">
                                Option {String.fromCharCode(65 + j)}
                              </label>
                              <input
                                type="text"
                                value={option}
                                onChange={(e) =>
                                  handleOptionChange(i, j, e.target.value)
                                }
                                className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 bg-gray-50 text-gray-800 placeholder-gray-500 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:bg-white transition-all duration-200 text-base"
                                placeholder={`Option ${String.fromCharCode(
                                  65 + j
                                )}`}
                                required
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Correct Answer */}
                      <div>
                        <label className="block text-base sm:text-lg font-semibold text-gray-700 mb-2">
                          Correct Answer
                        </label>
                        <select
                          value={q.answer}
                          onChange={(e) =>
                            handleQuestionChange(i, "answer", e.target.value)
                          }
                          className="w-full px-4 py-3 sm:py-4 rounded-xl border-2 border-gray-200 bg-gray-50 text-gray-800 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:bg-white transition-all duration-200 text-base sm:text-lg"
                          required
                        >
                          <option value="">Select the correct answer...</option>
                          {q.options.map((option, j) => (
                            <option
                              key={j}
                              value={option}
                              disabled={!option.trim()}
                            >
                              {option.trim()
                                ? `${String.fromCharCode(65 + j)}: ${option}`
                                : `Option ${String.fromCharCode(
                                    65 + j
                                  )} (empty)`}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}

                {questions.length === 0 && (
                  <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 lg:p-12 text-center border border-gray-100">
                    <div className="text-4xl sm:text-5xl lg:text-6xl mb-4">
                      📝
                    </div>
                    <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-700 mb-2">
                      No Questions Yet
                    </h3>
                    <p className="text-gray-500 mb-4 sm:mb-6 text-sm sm:text-base">
                      Start building your quiz by adding your first question!
                    </p>
                    <button
                      type="button"
                      onClick={addQuestion}
                      className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-semibold py-3 sm:py-4 px-6 sm:px-8 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200 text-base sm:text-lg"
                    >
                      Add First Question
                    </button>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              {questions.length > 0 && (
                <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 border border-gray-100">
                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-between items-center">
                    <div className="text-xs sm:text-sm text-gray-600 order-2 sm:order-1 text-center sm:text-left">
                      {questions.length} question
                      {questions.length !== 1 ? "s" : ""} in this quiz
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto order-1 sm:order-2">
                      <button
                        type="button"
                        onClick={() => router.push("/profile")}
                        className="w-full sm:w-auto bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 sm:py-4 px-6 sm:px-8 rounded-xl transition-all duration-200 text-base"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving || questions.length === 0}
                        className="w-full sm:w-auto bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-semibold py-3 sm:py-4 px-6 sm:px-8 rounded-xl shadow-lg transform hover:scale-105 disabled:hover:scale-100 transition-all duration-200 text-base disabled:cursor-not-allowed"
                      >
                        {saving ? (
                          <span className="flex items-center justify-center">
                            <svg
                              className="animate-spin -ml-1 mr-3 h-4 w-4 sm:h-5 sm:w-5 text-white"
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
                            <span className="hidden sm:inline">
                              Saving Changes...
                            </span>
                            <span className="sm:hidden">Saving...</span>
                          </span>
                        ) : (
                          <span className="flex items-center justify-center">
                            <span className="mr-2">💾</span>
                            <span className="hidden sm:inline">
                              Save Changes
                            </span>
                            <span className="sm:hidden">Save</span>
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </>
  );
};

export default EditQuizPage;
