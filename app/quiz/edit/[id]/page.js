"use client";

import { useEffect, useState, useContext } from "react";
import { useRouter, useParams } from "next/navigation";
import AuthContext from "@/context/AuthContext";
import Loading from "@/components/Loading";

const EditQuizPage = () => {
  const { user } = useContext(AuthContext);
  const router = useRouter();
  const params = useParams();
  const { id } = params;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user === null) {
      router.push("/login");
    } else if (id) {
      const fetchQuiz = async () => {
        const res = await fetch(`/api/quiz/${id}`);
        const data = await res.json();
        setTitle(data.quiz.title);
        setDescription(data.quiz.description);
        setQuestions(data.quiz.questions);
        setLoading(false);
      };
      fetchQuiz();
    }
  }, [user, router, id]);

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
    setSaving(true);
    for (const q of questions) {
      if (!q.options.includes(q.answer)) {
        alert(
          `The answer for question "${q.question}" is not one of the options.`
        );
        return;
      }
    }

    await fetch(`/api/quiz/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title,
        description,
        questions,
      }),
    });
    router.push("/profile");
    setSaving(false);
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-lg">
        <h1 className="text-4xl font-extrabold text-center mb-8 text-gray-800">
          Edit Quiz
        </h1>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="title"
              className="block text-lg font-semibold text-gray-700"
            >
              Title
            </label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-2 block w-full px-4 py-3 rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-lg"
              placeholder="Enter quiz title"
            />
          </div>
          <div>
            <label
              htmlFor="description"
              className="block text-lg font-semibold text-gray-700"
            >
              Description
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-2 block w-full px-4 py-3 rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-lg"
              placeholder="Enter quiz description"
            />
          </div>
          {questions.map((q, i) => (
            <div key={i} className="p-6 border-2 border-dashed rounded-lg">
              <h3 className="text-2xl font-bold mb-4 text-gray-700">
                Question {i + 1}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-lg font-semibold text-gray-700">
                    Question
                  </label>
                  <input
                    type="text"
                    value={q.question}
                    onChange={(e) =>
                      handleQuestionChange(i, "question", e.target.value)
                    }
                    className="mt-2 block w-full px-4 py-3 rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-lg"
                    placeholder={`Enter question ${i + 1}`}
                  />
                </div>
                {q.options.map((option, j) => (
                  <div key={j}>
                    <label className="block text-lg font-semibold text-gray-700">
                      Option {j + 1}
                    </label>
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => handleOptionChange(i, j, e.target.value)}
                      className="mt-2 block w-full px-4 py-3 rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-lg"
                      placeholder={`Enter option ${j + 1}`}
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-lg font-semibold text-gray-700">
                    Answer
                  </label>
                  <input
                    type="text"
                    value={q.answer}
                    onChange={(e) =>
                      handleQuestionChange(i, "answer", e.target.value)
                    }
                    className="mt-2 block w-full px-4 py-3 rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-lg"
                    placeholder="Enter the correct answer"
                  />
                </div>
              </div>
            </div>
          ))}
          <div className="flex justify-between items-center">
            <button
              type="button"
              onClick={addQuestion}
              className="bg-gray-200 cursor-pointer hover:bg-gray-300 text-gray-800 font-bold py-3 px-6 rounded-lg text-lg"
            >
              Add Question
            </button>
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-lg text-lg"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditQuizPage;
