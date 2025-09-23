"use client";

import { useEffect, useState, useContext } from "react";
import Link from "next/link";
import Loading from "@/components/Loading";
import AuthContext from "@/context/AuthContext";
import { useRouter } from "next/navigation";

const QuizzesPage = () => {
  const { user } = useContext(AuthContext);
  const router = useRouter();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user === null) {
      router.push("/login");
    } else {
      const fetchQuizzes = async () => {
        const res = await fetch("/api/quiz");
        const data = await res.json();
        setQuizzes(data.quizzes);
        setLoading(false);
      };

      fetchQuizzes();
    }
  }, [user, router]);

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto px-4 py-12">
        {/* Header Section */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-extrabold text-gray-800 mb-4">
            Available Quizzes
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Challenge yourself with our collection of engaging quizzes. Test
            your knowledge and compete with others!
          </p>
        </div>

        {/* Quizzes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {quizzes.map((quiz) => (
            <div
              key={quiz._id}
              className="bg-white rounded-xl shadow-lg hover:shadow-xl overflow-hidden transform hover:scale-105 transition-all duration-300 border border-gray-100"
            >
              <div className="bg-gradient-to-r from-indigo-500 to-purple-600 h-2"></div>
              <div className="p-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-3">
                  {quiz.title}
                </h2>
                <p className="text-gray-600 mb-6 line-clamp-3">
                  {quiz.description}
                </p>
                <div className="flex items-center justify-between">
                  <Link
                    href={`/quiz/${quiz._id}`}
                    className="inline-flex items-center bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200 transform hover:scale-105"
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
                  <div className="text-sm text-gray-500">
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
                There are no quizzes available at the moment. Check back later!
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
  );
};

export default QuizzesPage;
