"use client";

import { useEffect, useState, useContext } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthContext from "@/context/AuthContext";
import Loading from "@/components/Loading";

const ProfilePage = () => {
  const { user } = useContext(AuthContext);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const router = useRouter();

  useEffect(() => {
    if (user === null) {
      router.push("/login");
    } else {
      const fetchQuizzes = async () => {
        const res = await fetch(`/api/users/${user.id}/quizzes`);
        const data = await res.json();
        setQuizzes(data.quizzes);
        setLoading(false);
      };
      fetchQuizzes();
    }
  }, [user, router]);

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

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-extrabold text-center mb-8 text-gray-200">
        My Quizzes
      </h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {quizzes.map((quiz) => (
          <div
            key={quiz._id}
            className="bg-white rounded-lg shadow-lg overflow-hidden"
          >
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">
                {quiz.title}
              </h2>
              <p className="text-gray-600 mb-4">{quiz.description}</p>
              <div className="flex justify-between items-center">
                <Link
                  href={`/quiz/edit/${quiz._id}`}
                  className="inline-block bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-2 px-4 rounded-lg"
                >
                  Edit
                </Link>
                <button
                  onClick={() => handleDelete(quiz._id)}
                  className="inline-block bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg"
                  disabled={deleting === quiz._id}
                >
                  {deleting === quiz._id ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProfilePage;
