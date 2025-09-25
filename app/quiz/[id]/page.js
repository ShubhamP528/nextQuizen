"use client";

import { useEffect, useState, useContext } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Head from "next/head";
import Loading from "@/components/Loading";
import AuthContext from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

const QuizPage = () => {
  const { user, loading: authLoading } = useContext(AuthContext);
  const { success, error } = useToast();
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [score, setScore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const params = useParams();
  const router = useRouter();
  const { id } = params;

  useEffect(() => {
    if (!authLoading) {
      if (user === null) {
        // Redirect to login with quiz invite parameters
        router.push(
          `/login?invite=true&redirect=${encodeURIComponent(`/quiz/${id}`)}`
        );
      } else if (id) {
        const fetchQuiz = async () => {
          try {
            const res = await fetch(`/api/quiz/${id}`);
            const data = await res.json();

            if (res.ok) {
              // Check if user can access this quiz
              if (data.quiz.isPublic || data.quiz.createdBy === user.id) {
                setQuiz(data.quiz);
              } else {
                error("This quiz is private and you don't have access to it");
                router.push("/quizzes");
              }
            } else {
              error(data.message || "Failed to load quiz");
              router.push("/quizzes");
            }
          } catch (err) {
            console.error("Error fetching quiz:", err);
            error("Network error. Please check your connection.");
            router.push("/quizzes");
          } finally {
            setLoading(false);
          }
        };

        fetchQuiz();
      }
    }
  }, [id, user, authLoading, router, error]);

  const handleAnswerChange = (option) => {
    setAnswers({
      ...answers,
      [currentQuestionIndex]: option,
    });
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      handleSubmit();
    }
  };

  const handlePrevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = async () => {
    // Check if all questions are answered
    const unansweredQuestions = [];
    for (let i = 0; i < quiz.questions.length; i++) {
      if (!answers[i]) {
        unansweredQuestions.push(i + 1);
      }
    }

    if (unansweredQuestions.length > 0) {
      error(
        `Please answer question${
          unansweredQuestions.length > 1 ? "s" : ""
        } ${unansweredQuestions.join(", ")}`
      );
      return;
    }

    let correctAnswers = 0;
    quiz.questions.forEach((question, index) => {
      if (answers[index] === question.answer) {
        correctAnswers++;
      }
    });
    const calculatedScore = (correctAnswers / quiz.questions.length) * 100;
    setScore(calculatedScore);

    // Submit score to backend
    try {
      const token = localStorage.getItem("token");
      if (token) {
        const userData = JSON.parse(atob(token.split(".")[1]));
        const res = await fetch("/api/quiz/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            quiz: id,
            user: userData.id,
            score: calculatedScore,
          }),
        });

        if (res.ok) {
          success(`Quiz completed! You scored ${calculatedScore.toFixed(1)}%`);
        } else {
          error(
            "Failed to save your score, but you can still see your results"
          );
        }
      }
    } catch (err) {
      console.error("Error submitting quiz:", err);
      error("Failed to save your score, but you can still see your results");
    }
  };

  if (authLoading || loading) {
    return <Loading />;
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];

  return (
    <>
      <Head>
        <title>
          {quiz
            ? `${quiz.title} - QuizApp | Interactive Quiz`
            : "Quiz - QuizApp"}
        </title>
        <meta
          name="description"
          content={
            quiz
              ? `Take the "${quiz.title}" quiz on QuizApp. ${
                  quiz.description ||
                  "Test your knowledge with this interactive quiz."
                }`
              : "Take an interactive quiz on QuizApp and test your knowledge."
          }
        />
        <meta
          name="keywords"
          content={`quiz, ${
            quiz?.title || "interactive quiz"
          }, trivia, knowledge test, online quiz, ${
            quiz?.questions?.length || ""
          } questions`}
        />
        <meta
          property="og:title"
          content={
            quiz
              ? `${quiz.title} - QuizApp | Interactive Quiz`
              : "Quiz - QuizApp"
          }
        />
        <meta
          property="og:description"
          content={
            quiz
              ? `Take the "${quiz.title}" quiz on QuizApp. ${
                  quiz.description ||
                  "Test your knowledge with this interactive quiz."
                }`
              : "Take an interactive quiz on QuizApp and test your knowledge."
          }
        />
        <meta property="og:type" content="article" />
        <meta name="twitter:card" content="summary" />
        <meta
          name="twitter:title"
          content={quiz ? `${quiz.title} - QuizApp` : "Quiz - QuizApp"}
        />
        <meta
          name="twitter:description"
          content={
            quiz
              ? `Take the "${quiz.title}" quiz and test your knowledge!`
              : "Take an interactive quiz and test your knowledge!"
          }
        />
      </Head>
      <div className="min-h-screen bg-gradient-to-br from-violet-50 via-purple-50 to-fuchsia-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          {score === null ? (
            <div className="max-w-4xl mx-auto">
              {/* Quiz Header */}
              <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 mb-6 sm:mb-8 border border-gray-100">
                <div className="text-center mb-6">
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gray-800 mb-4">
                    {quiz.title}
                  </h1>
                  <p className="text-base sm:text-lg lg:text-xl text-gray-600 max-w-2xl mx-auto">
                    {quiz.description}
                  </p>
                </div>

                {/* Progress Bar */}
                <div className="mb-6">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-2 gap-1 sm:gap-0">
                    <span className="text-xs sm:text-sm font-semibold text-gray-600">
                      Question {currentQuestionIndex + 1} of{" "}
                      {quiz.questions.length}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-gray-600">
                      {Math.round(
                        ((currentQuestionIndex + 1) / quiz.questions.length) *
                          100
                      )}
                      % Complete
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className="bg-gradient-to-r from-violet-500 to-purple-600 h-3 rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${
                          ((currentQuestionIndex + 1) / quiz.questions.length) *
                          100
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Question Card */}
              <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 mb-6 sm:mb-8 border border-gray-100">
                <div className="mb-6 sm:mb-8">
                  <div className="flex items-center mb-4">
                    <div className="bg-gradient-to-r from-violet-500 to-purple-600 rounded-full w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center text-white font-bold text-base sm:text-lg mr-3 sm:mr-4">
                      {currentQuestionIndex + 1}
                    </div>
                    <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800">
                      Question {currentQuestionIndex + 1}
                    </h2>
                  </div>
                  <p className="text-base sm:text-lg lg:text-xl text-gray-700 leading-relaxed">
                    {currentQuestion.question}
                  </p>
                </div>

                {/* Answer Options */}
                <div className="grid gap-3 sm:gap-4 mb-6 sm:mb-8">
                  {currentQuestion.options.map((option, j) => (
                    <div
                      key={j}
                      className={`group relative p-4 sm:p-6 rounded-xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-105 ${
                        answers[currentQuestionIndex] === option
                          ? "bg-gradient-to-r from-violet-500 to-purple-600 text-white border-violet-500 shadow-lg"
                          : "bg-gray-50 hover:bg-violet-50 border-gray-200 hover:border-violet-300 text-gray-800"
                      }`}
                      onClick={() => handleAnswerChange(option)}
                    >
                      <div className="flex items-center">
                        <div
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center mr-3 sm:mr-4 font-bold text-sm sm:text-base ${
                            answers[currentQuestionIndex] === option
                              ? "bg-white text-violet-600 border-white"
                              : "border-gray-400 text-gray-600 group-hover:border-violet-400 group-hover:text-violet-600"
                          }`}
                        >
                          {String.fromCharCode(65 + j)}
                        </div>
                        <p className="text-base sm:text-lg font-medium flex-1">
                          {option}
                        </p>
                        {answers[currentQuestionIndex] === option && (
                          <svg
                            className="w-5 h-5 sm:w-6 sm:h-6 text-white"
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
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Navigation Buttons */}
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                  <button
                    onClick={handlePrevQuestion}
                    className="flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-4 sm:px-6 rounded-xl text-base sm:text-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer w-full sm:w-auto"
                    disabled={currentQuestionIndex === 0}
                  >
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5 mr-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                    Previous
                  </button>

                  <div className="flex space-x-1 sm:space-x-2 order-first sm:order-none">
                    {quiz.questions.map((_, index) => (
                      <div
                        key={index}
                        className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full ${
                          index === currentQuestionIndex
                            ? "bg-violet-500"
                            : answers[index]
                            ? "bg-green-400"
                            : "bg-gray-300"
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    onClick={handleNextQuestion}
                    className="flex items-center justify-center bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white font-semibold py-3 px-4 sm:px-6 rounded-xl text-base sm:text-lg transition-all duration-200 transform hover:scale-105 cursor-pointer w-full sm:w-auto"
                  >
                    {currentQuestionIndex < quiz.questions.length - 1
                      ? "Next"
                      : "Submit Quiz"}
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5 ml-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto">
              <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 lg:p-12 text-center border border-gray-100">
                {/* Score Display */}
                <div className="mb-6 sm:mb-8">
                  {score >= 80 ? (
                    <div className="text-4xl sm:text-5xl lg:text-6xl mb-4">
                      🎉
                    </div>
                  ) : score >= 60 ? (
                    <div className="text-4xl sm:text-5xl lg:text-6xl mb-4">
                      👍
                    </div>
                  ) : (
                    <div className="text-4xl sm:text-5xl lg:text-6xl mb-4">
                      📚
                    </div>
                  )}

                  <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-800 mb-4">
                    {score.toFixed(0)}%
                  </h2>

                  <div
                    className={`text-lg sm:text-xl lg:text-2xl font-bold mb-4 sm:mb-6 ${
                      score >= 80
                        ? "text-green-600"
                        : score >= 60
                        ? "text-yellow-600"
                        : "text-red-600"
                    }`}
                  >
                    {score >= 80
                      ? "Excellent!"
                      : score >= 60
                      ? "Good Job!"
                      : "Keep Learning!"}
                  </div>

                  <p className="text-gray-600 text-base sm:text-lg">
                    You answered{" "}
                    {Math.round((score / 100) * quiz.questions.length)} out of{" "}
                    {quiz.questions.length} questions correctly.
                  </p>
                </div>

                {/* Score Visualization */}
                <div className="mb-6 sm:mb-8">
                  <div className="w-full bg-gray-200 rounded-full h-3 sm:h-4 mb-4">
                    <div
                      className={`h-3 sm:h-4 rounded-full transition-all duration-1000 ease-out ${
                        score >= 80
                          ? "bg-gradient-to-r from-green-400 to-green-600"
                          : score >= 60
                          ? "bg-gradient-to-r from-yellow-400 to-yellow-600"
                          : "bg-gradient-to-r from-red-400 to-red-600"
                      }`}
                      style={{ width: `${score}%` }}
                    ></div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
                  <button
                    onClick={() => router.push("/quizzes")}
                    className="flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-4 sm:px-6 rounded-xl text-base sm:text-lg transition-all duration-200 cursor-pointer w-full sm:w-auto"
                  >
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5 mr-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                    Back to Quizzes
                  </button>

                  <Link
                    href={`/quiz/${id}/leaderboard`}
                    className="flex items-center justify-center bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold py-3 px-4 sm:px-6 rounded-xl text-base sm:text-lg transition-all duration-200 transform hover:scale-105 w-full sm:w-auto"
                  >
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5 mr-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                      />
                    </svg>
                    View Leaderboard
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default QuizPage;
