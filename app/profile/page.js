"use client";

import { useEffect, useState, useContext } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthContext from "@/context/AuthContext";
import Loading from "@/components/Loading";

const ProfilePage = () => {
  const { user, loading: authLoading } = useContext(AuthContext);
  const [quizzes, setQuizzes] = useState([]);
  const [playedQuizzes, setPlayedQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const router = useRouter();

  useEffect(() => {
    if (!authLoading) {
      if (user === null) {
        router.push("/login");
      } else {
        const fetchData = async () => {
          try {
            // Fetch created quizzes
            const quizzesRes = await fetch(`/api/users/${user.id}/quizzes`);
            const quizzesData = await quizzesRes.json();
            setQuizzes(quizzesData.quizzes);

            // Fetch played quizzes (quiz results)
            const playedRes = await fetch(`/api/users/${user.id}/results`);
            if (playedRes.ok) {
              const playedData = await playedRes.json();
              // Filter out results where quiz is null or undefined
              const validResults = (playedData.results || []).filter(
                (result) => result.quiz && result.quiz._id && result.quiz.title
              );
              setPlayedQuizzes(validResults);
            }
          } catch (error) {
            console.error("Error fetching data:", error);
          } finally {
            setLoading(false);
          }
        };
        fetchData();
      }
    }
  }, [user, authLoading, router]);

  const handleDelete = async (id) => {
    if (confirm("Are you sure you want to delete this quiz?")) {
      setDeleting(id);
      await fetch(`/api/quiz/${id}`, {
        method: "DELETE",
      });
      setQuizzes(quizzes.filter((quiz) => quiz._id !== id));
      setDeleting(null);
    }
  };

  if (authLoading || loading) {
    return <Loading />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-pink-50 to-orange-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Profile Header */}
        <div className="text-center mb-8 sm:mb-12">
          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-4xl mx-auto border border-gray-100">
            <div className="flex flex-col items-center">
              {/* Avatar */}
              <div className="bg-gradient-to-r from-rose-500 to-pink-500 rounded-full w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center mb-4 sm:mb-6">
                <svg
                  className="w-10 h-10 sm:w-12 sm:h-12 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gray-800 mb-2 text-center">
                Welcome back, {user?.username || "User"}!
              </h1>
              <p className="text-base sm:text-lg lg:text-xl text-gray-600 mb-6 text-center">
                Manage your quizzes and track your progress
              </p>

              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 sm:p-4 rounded-xl border border-blue-200">
                  <div className="text-xl sm:text-2xl font-bold text-blue-600">
                    {quizzes.length}
                  </div>
                  <div className="text-xs sm:text-sm text-blue-600 font-semibold">
                    Quizzes Created
                  </div>
                </div>
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-3 sm:p-4 rounded-xl border border-green-200">
                  <div className="text-xl sm:text-2xl font-bold text-green-600">
                    {quizzes.reduce(
                      (total, quiz) => total + (quiz.questions?.length || 0),
                      0
                    )}
                  </div>
                  <div className="text-xs sm:text-sm text-green-600 font-semibold">
                    Total Questions
                  </div>
                </div>
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-3 sm:p-4 rounded-xl border border-amber-200">
                  <div className="text-xl sm:text-2xl font-bold text-amber-600">
                    {playedQuizzes.length}
                  </div>
                  <div className="text-xs sm:text-sm text-amber-600 font-semibold">
                    Quizzes Played
                  </div>
                </div>
                <div className="bg-gradient-to-r from-purple-50 to-violet-50 p-3 sm:p-4 rounded-xl border border-purple-200">
                  <div className="text-xl sm:text-2xl font-bold text-purple-600">
                    {playedQuizzes.length > 0
                      ? (
                          playedQuizzes.reduce(
                            (sum, result) => sum + result.score,
                            0
                          ) / playedQuizzes.length
                        ).toFixed(1)
                      : 0}
                    %
                  </div>
                  <div className="text-xs sm:text-sm text-purple-600 font-semibold">
                    Average Score
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center mb-8 sm:mb-12">
          <Link
            href="/quiz/create"
            className="flex items-center bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-bold py-3 sm:py-4 px-6 sm:px-8 rounded-xl text-base sm:text-lg transition-all duration-200 transform hover:scale-105"
          >
            <svg
              className="w-5 h-5 sm:w-6 sm:h-6 mr-2"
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
            Create New Quiz
          </Link>
        </div>

        {/* Quizzes Section */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-3">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-800">
              My Quizzes
            </h2>
            <span className="bg-rose-100 text-rose-800 px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold self-start sm:self-auto">
              {quizzes.length} quiz{quizzes.length !== 1 ? "es" : ""}
            </span>
          </div>

          {quizzes.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
              {quizzes.map((quiz) => (
                <div
                  key={quiz._id}
                  className="bg-white rounded-2xl shadow-lg hover:shadow-xl overflow-hidden transform hover:scale-105 transition-all duration-300 border border-gray-100"
                >
                  <div className="bg-gradient-to-r from-rose-400 to-pink-500 h-2"></div>
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <h3 className="text-xl font-bold text-gray-800 flex-1 mr-2">
                        {quiz.title}
                      </h3>
                      <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs font-semibold">
                        {quiz.questions?.length || 0} Q's
                      </span>
                    </div>

                    <p className="text-gray-600 mb-6 line-clamp-3">
                      {quiz.description}
                    </p>

                    <div className="flex gap-3">
                      <Link
                        href={`/quiz/edit/${quiz._id}`}
                        className="flex-1 flex items-center justify-center bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 transform hover:scale-105"
                      >
                        <svg
                          className="w-4 h-4 mr-2"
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
                        Edit
                      </Link>

                      <button
                        onClick={() => handleDelete(quiz._id)}
                        className="flex items-center justify-center bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none cursor-pointer"
                        disabled={deleting === quiz._id}
                      >
                        {deleting === quiz._id ? (
                          <div className="flex items-center">
                            <svg
                              className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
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
                            Deleting...
                          </div>
                        ) : (
                          <>
                            <svg
                              className="w-4 h-4 mr-2"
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
                            Delete
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Empty State */
            <div className="text-center py-16">
              <div className="bg-white rounded-2xl shadow-lg p-12 max-w-md mx-auto border border-gray-100">
                <div className="text-6xl mb-6">📝</div>
                <h3 className="text-2xl font-bold text-gray-800 mb-4">
                  No Quizzes Yet
                </h3>
                <p className="text-gray-600 mb-8">
                  You haven't created any quizzes yet. Start by creating your
                  first quiz!
                </p>
                <Link
                  href="/quiz/create"
                  className="inline-flex items-center bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 transform hover:scale-105"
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
                  Create Your First Quiz
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Played Quizzes Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-gray-800">
              Quiz Leaderboards
            </h2>
            <span className="bg-amber-100 text-amber-800 px-4 py-2 rounded-full text-sm font-semibold">
              {playedQuizzes.length} quiz
              {playedQuizzes.length !== 1 ? "es" : ""} played
            </span>
          </div>

          {playedQuizzes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {playedQuizzes
                .filter((result) => result.quiz && result.quiz._id) // Additional safety filter
                .map((result) => (
                  <div
                    key={result._id}
                    className="bg-white rounded-2xl shadow-lg hover:shadow-xl overflow-hidden transform hover:scale-105 transition-all duration-300 border border-gray-100"
                  >
                    <div className="bg-gradient-to-r from-amber-400 to-orange-500 h-2"></div>
                    <div className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <h3 className="text-xl font-bold text-gray-800 flex-1 mr-2">
                          {result.quiz.title}
                        </h3>
                        <div
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            result.score >= 90
                              ? "bg-green-100 text-green-800"
                              : result.score >= 80
                              ? "bg-blue-100 text-blue-800"
                              : result.score >= 70
                              ? "bg-yellow-100 text-yellow-800"
                              : result.score >= 60
                              ? "bg-orange-100 text-orange-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {result.score?.toFixed(1)}%
                        </div>
                      </div>

                      <p className="text-gray-600 mb-4 line-clamp-2">
                        {result.quiz.description || "No description available"}
                      </p>

                      {/* Performance Badge */}
                      <div className="flex items-center mb-6">
                        <div
                          className={`w-3 h-3 rounded-full mr-2 ${
                            result.score >= 90
                              ? "bg-green-500"
                              : result.score >= 80
                              ? "bg-blue-500"
                              : result.score >= 70
                              ? "bg-yellow-500"
                              : result.score >= 60
                              ? "bg-orange-500"
                              : "bg-red-500"
                          }`}
                        ></div>
                        <span className="text-sm font-medium text-gray-600">
                          {result.score >= 90
                            ? "Excellent Performance"
                            : result.score >= 80
                            ? "Great Performance"
                            : result.score >= 70
                            ? "Good Performance"
                            : result.score >= 60
                            ? "Fair Performance"
                            : "Needs Improvement"}
                        </span>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-3">
                        <Link
                          href={`/quiz/${result.quiz._id}`}
                          className="flex-1 flex items-center justify-center bg-gradient-to-r from-blue-400 to-indigo-500 hover:from-blue-500 hover:to-indigo-600 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 transform hover:scale-105"
                        >
                          <svg
                            className="w-4 h-4 mr-2"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                            />
                          </svg>
                          Retake
                        </Link>

                        <Link
                          href={`/quiz/${result.quiz._id}/leaderboard`}
                          className="flex items-center justify-center bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 transform hover:scale-105"
                        >
                          <svg
                            className="w-4 h-4 mr-2"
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
                          Leaderboard
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            /* Empty State for Played Quizzes */
            <div className="text-center py-16">
              <div className="bg-white rounded-2xl shadow-lg p-12 max-w-md mx-auto border border-gray-100">
                <div className="text-6xl mb-6">🏆</div>
                <h3 className="text-2xl font-bold text-gray-800 mb-4">
                  No Quizzes Played Yet
                </h3>
                <p className="text-gray-600 mb-8">
                  Start taking quizzes to see your performance and compete on
                  leaderboards!
                </p>
                <Link
                  href="/quizzes"
                  className="inline-flex items-center bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 transform hover:scale-105"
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
                      d="M13 10V3L4 14h7v7l9-11h-7z"
                    />
                  </svg>
                  Browse Quizzes
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
