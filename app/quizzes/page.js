"use client";

import { useEffect, useState, useContext } from "react";
import Link from "next/link";
import Head from "next/head";
import Loading from "@/components/Loading";
import AuthContext from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useRouter } from "next/navigation";

const QuizzesPage = () => {
  const { user, loading: authLoading } = useContext(AuthContext);
  const { error } = useToast();
  const router = useRouter();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Browse Quizzes | QuizApp";
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (user === null) {
        router.push("/login");
      } else {
        const fetchQuizzes = async () => {
          try {
            const res = await fetch("/api/quiz");
            const data = await res.json();

            if (res.ok) {
              setQuizzes(data.quizzes || []);
            } else {
              error(data.message || "Failed to load quizzes");
            }
          } catch (err) {
            console.error("Error fetching quizzes:", err);
            error("Network error. Please check your connection and try again.");
          } finally {
            setLoading(false);
          }
        };

        fetchQuizzes();
      }
    }
  }, [user, authLoading, router, error]);

  if (authLoading || loading) {
    return <Loading />;
  }

  return (
    <>
      <Head>
        <title>
          Browse Quizzes - QuizApp | Discover & Play Interactive Quizzes
        </title>
        <meta
          name="description"
          content="Discover thousands of interactive quizzes on QuizApp. Test your knowledge on various topics, compete with friends, and learn something new every day."
        />
        <meta
          name="keywords"
          content="browse quizzes, public quizzes, quiz library, interactive quizzes, trivia games, knowledge tests, educational quizzes, fun quizzes"
        />
        <meta
          property="og:title"
          content="Browse Quizzes - QuizApp | Discover & Play Interactive Quizzes"
        />
        <meta
          property="og:description"
          content="Discover thousands of interactive quizzes on QuizApp. Test your knowledge on various topics, compete with friends, and learn something new every day."
        />
      </Head>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          {/* Header Section */}
          <div className="text-center mb-8 sm:mb-12">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-800 mb-4">
              Available Quizzes
            </h1>
            <p className="text-base sm:text-lg lg:text-xl text-gray-600 max-w-2xl mx-auto px-4">
              Challenge yourself with our collection of engaging quizzes. Test
              your knowledge and compete with others!
            </p>
          </div>

          {/* Quizzes Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            {quizzes.map((quiz) => (
              <div
                key={quiz._id}
                className="bg-white rounded-xl shadow-lg hover:shadow-xl overflow-hidden transform hover:scale-105 transition-all duration-300 border border-gray-100"
              >
                <div className="bg-gradient-to-r from-indigo-500 to-purple-600 h-2"></div>
                <div className="p-4 sm:p-6">
                  <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 mb-3">
                    {quiz.title}
                  </h2>
                  <p className="text-gray-600 mb-4 sm:mb-6 line-clamp-3 text-sm sm:text-base">
                    {quiz.description}
                  </p>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <Link
                      href={`/quiz/${quiz._id}`}
                      className="inline-flex items-center justify-center bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold py-3 px-4 sm:px-6 rounded-lg transition-all duration-200 transform hover:scale-105 text-sm sm:text-base"
                    >
                      Start Quiz
                      <svg
                        className="ml-2 w-4 h-4"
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
                    </Link>
                    <div className="text-xs sm:text-sm text-gray-500 text-center sm:text-right">
                      {quiz.questions?.length || 0} questions
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Empty State */}
          {quizzes.length === 0 && (
            <div className="text-center py-16">
              <div className="bg-white rounded-xl shadow-lg p-8 max-w-md mx-auto">
                <div className="text-6xl mb-4">📚</div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">
                  No Quizzes Available
                </h3>
                <p className="text-gray-600 mb-6">
                  There are no quizzes available at the moment. Check back
                  later!
                </p>
                <Link
                  href="/"
                  className="inline-block bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                >
                  Go Home
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default QuizzesPage;
