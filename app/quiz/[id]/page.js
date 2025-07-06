"use client";

import { useEffect, useState, useContext } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Loading from "@/components/Loading";
import AuthContext from "@/context/AuthContext";

const QuizPage = () => {
  const { user } = useContext(AuthContext);
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [score, setScore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const params = useParams();
  const router = useRouter();
  const { id } = params;

  useEffect(() => {
    if (user === null) {
      router.push("/login");
    }
    if (id) {
      const fetchQuiz = async () => {
        const res = await fetch(`/api/quiz/${id}`);
        const data = await res.json();
        setQuiz(data.quiz);
        setLoading(false);
      };

      fetchQuiz();
    }
  }, [id]);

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
    let correctAnswers = 0;
    quiz.questions.forEach((question, index) => {
      if (answers[index] === question.answer) {
        correctAnswers++;
      }
    });
    const calculatedScore = (correctAnswers / quiz.questions.length) * 100;
    setScore(calculatedScore);

    const token = localStorage.getItem("token");
    if (token) {
      const user = JSON.parse(atob(token.split(".")[1]));
      await fetch("/api/quiz/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          quiz: id,
          user: user.id,
          score: calculatedScore,
        }),
      });
    }
  };

  if (loading) {
    return <Loading />;
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];

  return (
    <div className="container mx-auto px-4 py-8 flex flex-col items-center">
      {score === null ? (
        <div className="w-full max-w-2xl bg-white p-8 rounded-lg shadow-lg">
          <h1 className="text-3xl font-bold mb-2 text-center text-black">
            {quiz.title}
          </h1>
          <p className="text-gray-600 mb-6 text-center">{quiz.description}</p>
          <div className="mb-6">
            <p className="text-2xl font-semibold text-gray-800">
              {currentQuestionIndex + 1}. {currentQuestion.question}
            </p>
          </div>
          <div className="space-y-4">
            {currentQuestion.options.map((option, j) => (
              <div
                key={j}
                className={`p-4 rounded-lg text-black border cursor-pointer transition-all duration-300 ${
                  answers[currentQuestionIndex] === option
                    ? "bg-indigo-500 text-white border-indigo-500"
                    : "bg-white hover:bg-indigo-100"
                }`}
                onClick={() => handleAnswerChange(option)}
              >
                <p className="text-lg">{option}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 flex justify-between">
            <button
              onClick={handlePrevQuestion}
              className="bg-gray-300 cursor-pointer hover:bg-gray-400 text-gray-800 font-bold py-3 px-6 rounded-lg text-lg"
              disabled={currentQuestionIndex === 0}
            >
              Previous
            </button>
            <button
              onClick={handleNextQuestion}
              className="bg-indigo-600 cursor-pointer hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-lg text-lg"
            >
              {currentQuestionIndex < quiz.questions.length - 1
                ? "Next"
                : "Submit"}
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-2xl bg-white p-8 rounded-lg shadow-lg text-center">
          <h2 className="text-4xl font-extrabold text-gray-800">
            Your Score: {score.toFixed(2)}%
          </h2>
          <div className="flex justify-center space-x-4 mt-8">
            <button
              onClick={() => router.push("/")}
              className="bg-gray-500 cursor-pointer hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg text-lg"
            >
              Back to Quizzes
            </button>
            <Link
              href={`/quiz/${id}/leaderboard`}
              className="bg-green-500 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg text-lg"
            >
              View Leaderboard
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizPage;
