"use client";

import Link from "next/link";
import { useContext } from "react";
import AuthContext from "@/context/AuthContext";

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);

  return (
    <nav className="bg-gray-800 p-4">
      <div className="container mx-auto flex justify-between items-center">
        <Link href="/" className="text-white text-2xl font-bold">
          QuizApp
        </Link>
        <div className="space-x-4">
          {user ? (
            <>
              <Link href="/quizzes" className="text-gray-300 hover:text-white">
                Quizzes
              </Link>
              <Link
                href="/quiz/create"
                className="text-gray-300 hover:text-white"
              >
                Create Quiz
              </Link>
              <Link href="/profile" className="text-gray-300 hover:text-white">
                Profile
              </Link>
              <button
                onClick={logout}
                className="text-gray-300 cursor-pointer hover:text-white"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-gray-300 hover:text-white">
                Login
              </Link>
              <Link href="/register" className="text-gray-300 hover:text-white">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
