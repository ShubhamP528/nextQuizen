"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Head from "next/head";
import Loading from "@/components/Loading";

const LeaderboardPage = () => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const params = useParams();
  const { id } = params;

  useEffect(() => {
    if (id) {
      const fetchLeaderboard = async () => {
        const res = await fetch(`/api/quiz/${id}/leaderboard`);
        const data = await res.json();
        setResults(data.results);
        setLoading(false);
      };

      fetchLeaderboard();
    }
  }, [id]);

  if (loading) {
    return <Loading />;
  }

  return (
    <>
      <Head>
        <title>Quiz Leaderboard - QuizApp | Top Performers & Rankings</title>
        <meta
          name="description"
          content="View the quiz leaderboard and see top performers. Compare scores, rankings, and compete with other quiz takers on QuizApp."
        />
        <meta
          name="keywords"
          content="quiz leaderboard, rankings, top scores, quiz competition, high scores, quiz results, performance comparison"
        />
        <meta
          property="og:title"
          content="Quiz Leaderboard - QuizApp | Top Performers & Rankings"
        />
        <meta
          property="og:description"
          content="View the quiz leaderboard and see top performers. Compare scores, rankings, and compete with other quiz takers."
        />
        <meta property="og:type" content="article" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content="Quiz Leaderboard - QuizApp" />
        <meta
          name="twitter:description"
          content="Check out the quiz leaderboard and see who's leading the competition!"
        />
      </Head>
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-red-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          {/* Header Section */}
          <div className="text-center mb-8 sm:mb-12">
            <div className="inline-flex items-center bg-gradient-to-r from-amber-500 to-orange-500 rounded-full px-4 sm:px-6 py-2 mb-4 sm:mb-6">
              <svg
                className="w-5 h-5 sm:w-6 sm:h-6 text-white mr-2"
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
              <span className="text-white font-semibold text-sm sm:text-base">
                Quiz Leaderboard
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-800 mb-4">
              🏆 Top Performers
            </h1>
            <p className="text-base sm:text-lg lg:text-xl text-gray-600 max-w-2xl mx-auto px-4">
              See how you stack up against other quiz takers. Compete for the
              top spot!
            </p>
          </div>

          {results.length > 0 ? (
            <>
              {/* Top 3 Podium */}
              {results.length >= 3 && (
                <div className="flex flex-col sm:flex-row justify-center items-end mb-8 sm:mb-12 space-y-4 sm:space-y-0 sm:space-x-4">
                  {/* Mobile: Show 1st place first, then 2nd and 3rd */}
                  <div className="sm:hidden flex flex-col space-y-4">
                    {/* 1st Place - Mobile */}
                    <div className="text-center">
                      <div className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl p-6 sm:p-8 mb-4 transform hover:scale-105 transition-all duration-300 shadow-xl">
                        <div className="bg-white rounded-full w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center mx-auto mb-4">
                          <span className="text-2xl sm:text-3xl font-bold text-yellow-600">
                            1
                          </span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-bold text-white mb-2">
                          {results[0]?.user?.name}
                        </h3>
                        <div className="bg-white/20 rounded-lg px-3 sm:px-4 py-1 sm:py-2">
                          <span className="text-white font-bold text-base sm:text-lg">
                            {results[0]?.score?.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="text-4xl sm:text-5xl">🥇</div>
                    </div>

                    <div className="flex justify-center space-x-4">
                      {/* 2nd Place - Mobile */}
                      <div className="text-center">
                        <div className="bg-gradient-to-br from-gray-300 to-gray-400 rounded-2xl p-4 mb-4 transform hover:scale-105 transition-all duration-300 shadow-lg">
                          <div className="bg-white rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-2">
                            <span className="text-lg font-bold text-gray-600">
                              2
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-white mb-2">
                            {results[1]?.user?.name}
                          </h3>
                          <div className="bg-white/20 rounded-lg px-2 py-1">
                            <span className="text-white font-semibold text-xs">
                              {results[1]?.score?.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <div className="text-2xl">🥈</div>
                      </div>

                      {/* 3rd Place - Mobile */}
                      <div className="text-center">
                        <div className="bg-gradient-to-br from-amber-600 to-orange-700 rounded-2xl p-4 mb-4 transform hover:scale-105 transition-all duration-300 shadow-lg">
                          <div className="bg-white rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-2">
                            <span className="text-lg font-bold text-amber-600">
                              3
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-white mb-2">
                            {results[2]?.user?.name}
                          </h3>
                          <div className="bg-white/20 rounded-lg px-2 py-1">
                            <span className="text-white font-semibold text-xs">
                              {results[2]?.score?.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <div className="text-2xl">🥉</div>
                      </div>
                    </div>
                  </div>

                  {/* Desktop: Traditional podium layout */}
                  <div className="hidden sm:flex justify-center items-end space-x-4">
                    {/* 2nd Place */}
                    <div className="text-center">
                      <div className="bg-gradient-to-br from-gray-300 to-gray-400 rounded-2xl p-6 mb-4 transform hover:scale-105 transition-all duration-300 shadow-lg">
                        <div className="bg-white rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                          <span className="text-2xl font-bold text-gray-600">
                            2
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-white mb-2">
                          {results[1]?.user?.name}
                        </h3>
                        <div className="bg-white/20 rounded-lg px-3 py-1">
                          <span className="text-white font-semibold">
                            {results[1]?.score?.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="text-4xl">🥈</div>
                    </div>

                    {/* 1st Place */}
                    <div className="text-center">
                      <div className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl p-8 mb-4 transform hover:scale-105 transition-all duration-300 shadow-xl">
                        <div className="bg-white rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                          <span className="text-3xl font-bold text-yellow-600">
                            1
                          </span>
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">
                          {results[0]?.user?.name}
                        </h3>
                        <div className="bg-white/20 rounded-lg px-4 py-2">
                          <span className="text-white font-bold text-lg">
                            {results[0]?.score?.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="text-5xl">🥇</div>
                    </div>

                    {/* 3rd Place */}
                    <div className="text-center">
                      <div className="bg-gradient-to-br from-amber-600 to-orange-700 rounded-2xl p-6 mb-4 transform hover:scale-105 transition-all duration-300 shadow-lg">
                        <div className="bg-white rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                          <span className="text-2xl font-bold text-amber-600">
                            3
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-white mb-2">
                          {results[2]?.user?.name}
                        </h3>
                        <div className="bg-white/20 rounded-lg px-3 py-1">
                          <span className="text-white font-semibold">
                            {results[2]?.score?.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="text-4xl">🥉</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Full Leaderboard */}
              <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
                <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-4 sm:px-6 py-4">
                  <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-white flex items-center">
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
                        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                      />
                    </svg>
                    Complete Rankings
                  </h2>
                </div>

                <div className="divide-y divide-gray-100">
                  {results.map((result, index) => (
                    <div
                      key={result._id}
                      className={`flex items-center justify-between p-4 sm:p-6 hover:bg-gray-50 transition-colors ${
                        index < 3
                          ? "bg-gradient-to-r from-yellow-50 to-orange-50"
                          : ""
                      }`}
                    >
                      <div className="flex items-center space-x-3 sm:space-x-4">
                        {/* Rank Badge */}
                        <div
                          className={`flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full font-bold text-base sm:text-lg ${
                            index === 0
                              ? "bg-gradient-to-r from-yellow-400 to-orange-500 text-white"
                              : index === 1
                              ? "bg-gradient-to-r from-gray-300 to-gray-400 text-white"
                              : index === 2
                              ? "bg-gradient-to-r from-amber-600 to-orange-700 text-white"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {index + 1}
                        </div>

                        {/* User Info */}
                        <div className="min-w-0 flex-1">
                          <h3 className="text-base sm:text-lg font-semibold text-gray-800 truncate">
                            {result.user.name}
                          </h3>
                          <p className="text-xs sm:text-sm text-gray-500">
                            {index < 3 ? "Top Performer" : "Participant"}
                          </p>
                        </div>
                      </div>

                      {/* Score and Badge */}
                      <div className="flex items-center space-x-2 sm:space-x-4">
                        <div className="text-right">
                          <div className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800">
                            {result.score.toFixed(1)}%
                          </div>
                          <div
                            className={`text-xs sm:text-sm font-medium ${
                              result.score >= 90
                                ? "text-green-600"
                                : result.score >= 80
                                ? "text-blue-600"
                                : result.score >= 70
                                ? "text-yellow-600"
                                : result.score >= 60
                                ? "text-orange-600"
                                : "text-red-600"
                            }`}
                          >
                            {result.score >= 90
                              ? "Excellent"
                              : result.score >= 80
                              ? "Great"
                              : result.score >= 70
                              ? "Good"
                              : result.score >= 60
                              ? "Fair"
                              : "Needs Improvement"}
                          </div>
                        </div>

                        {/* Trophy Icons */}
                        {index < 3 && (
                          <div className="text-xl sm:text-2xl">
                            {index === 0 ? "🏆" : index === 1 ? "🥈" : "🥉"}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stats Section */}
              <div className="mt-8 sm:mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-lg border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-gray-600">
                        Total Participants
                      </p>
                      <p className="text-2xl sm:text-3xl font-bold text-gray-800">
                        {results.length}
                      </p>
                    </div>
                    <div className="bg-blue-100 rounded-full p-2 sm:p-3">
                      <svg
                        className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">
                        Average Score
                      </p>
                      <p className="text-3xl font-bold text-gray-800">
                        {results.length > 0
                          ? (
                              results.reduce((sum, r) => sum + r.score, 0) /
                              results.length
                            ).toFixed(1)
                          : 0}
                        %
                      </p>
                    </div>
                    <div className="bg-green-100 rounded-full p-3">
                      <svg
                        className="w-6 h-6 text-green-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">
                        Highest Score
                      </p>
                      <p className="text-3xl font-bold text-gray-800">
                        {results.length > 0 ? results[0]?.score?.toFixed(1) : 0}
                        %
                      </p>
                    </div>
                    <div className="bg-yellow-100 rounded-full p-3">
                      <svg
                        className="w-6 h-6 text-yellow-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Empty State */
            <div className="text-center py-16">
              <div className="bg-white rounded-2xl shadow-lg p-12 max-w-md mx-auto border border-gray-100">
                <div className="text-6xl mb-6">🏆</div>
                <h3 className="text-2xl font-bold text-gray-800 mb-4">
                  No Results Yet
                </h3>
                <p className="text-gray-600 mb-8">
                  Be the first to take this quiz and claim the top spot on the
                  leaderboard!
                </p>
                <button
                  onClick={() => window.history.back()}
                  className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 transform hover:scale-105 cursor-pointer"
                >
                  Take Quiz Now
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default LeaderboardPage;
