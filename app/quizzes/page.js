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
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-extrabold  text-center mb-8 text-gray-300">
        Available Quizzes
      </h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {quizzes.map((quiz) => (
          <div
            key={quiz._id}
            className="bg-white rounded-lg shadow-lg overflow-hidden transform hover:scale-105 transition-transform duration-300"
          >
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">
                {quiz.title}
              </h2>
              <p className="text-gray-600 mb-4">{quiz.description}</p>
              <Link
                href={`/quiz/${quiz._id}`}
                className="inline-block bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg"
              >
                Start Quiz
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default QuizzesPage;
