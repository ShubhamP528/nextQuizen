"use client";

import { useState, useContext, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FiEye, FiEyeOff } from "react-icons/fi";
import AuthContext from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import Loading from "@/components/Loading";

const RegisterPage = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [redirectMessage, setRedirectMessage] = useState("");
  const router = useRouter();
  const { user, login, loading: authLoading } = useContext(AuthContext);
  const { success, error } = useToast();

  useEffect(() => {
    document.title = "Register | QuizApp";
  }, []);

  useEffect(() => {
    // Check if user came from quiz invite (client-side only)
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const isInvite = urlParams.get("invite");
      const redirectUrl = urlParams.get("redirect");

      if (
        isInvite === "true" &&
        redirectUrl &&
        redirectUrl.includes("/quiz/")
      ) {
        setRedirectMessage(
          "🎯 You've been invited to take a quiz! Create an account to get started."
        );
      }
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user && typeof window !== "undefined") {
      // Check if there's a redirect URL in query params
      const urlParams = new URLSearchParams(window.location.search);
      const redirectUrl = urlParams.get("redirect");
      if (redirectUrl) {
        router.push(decodeURIComponent(redirectUrl));
      } else {
        router.push("/");
      }
    }
  }, [user, authLoading, router]);

  if (authLoading) {
    return <Loading />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!name.trim()) {
      error("Please enter your full name");
      return;
    }

    if (!email.trim()) {
      error("Please enter your email address");
      return;
    }

    if (!password.trim()) {
      error("Please enter a password");
      return;
    }

    if (password.length < 6) {
      error("Password must be at least 6 characters long");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        // If registration is successful and a token is returned, log the user in automatically
        if (data.token) {
          success(`Welcome to QuizApp, ${data.name}! You're now logged in.`);
          // Check if there's a redirect URL in query params
          if (typeof window !== "undefined") {
            const urlParams = new URLSearchParams(window.location.search);
            const redirectUrl = urlParams.get("redirect");
            if (redirectUrl) {
              login(data.token, decodeURIComponent(redirectUrl));
            } else {
              login(data.token);
            }
          } else {
            login(data.token);
          }
        } else {
          // Fallback: if no token is returned, redirect to login
          success("Account created successfully! Please log in.");
          router.push("/login");
        }
      } else {
        error(
          data.message || data.error || "Registration failed. Please try again."
        );
      }
    } catch (err) {
      console.error("Registration error:", err);
      error("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 flex items-center justify-center py-8 sm:py-12 px-4 transition-colors duration-300">
      <div className="w-full max-w-md">
        {/* Logo/Brand Section */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center mx-auto mb-3 sm:mb-4">
            <svg
              className="w-7 h-7 sm:w-8 sm:h-8 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
              />
            </svg>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-800 mb-2">
            Join QuizApp!
          </h1>
          <p className="text-gray-600 text-sm sm:text-base">
            Create your account and start building amazing quizzes
          </p>
        </div>

        {/* Registration Form */}
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 border border-gray-100 transition-colors duration-300">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name Field */}
            <div>
              <label
                className="block text-lg font-semibold text-gray-700 mb-2"
                htmlFor="name"
              >
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg
                    className="h-5 w-5 text-gray-400"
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
                <input
                  className="block w-full pl-10 pr-4 py-4 rounded-xl border-2 border-gray-200 bg-gray-50 text-gray-800 placeholder-gray-500 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 focus:bg-white transition-all duration-200 text-lg"
                  id="name"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Email Field */}
            <div>
              <label
                className="block text-lg font-semibold text-gray-700 mb-2"
                htmlFor="email"
              >
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg
                    className="h-5 w-5 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"
                    />
                  </svg>
                </div>
                <input
                  className="block w-full pl-10 pr-4 py-4 rounded-xl border-2 border-gray-200 bg-gray-50 text-gray-800 placeholder-gray-500 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 focus:bg-white transition-all duration-200 text-lg"
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label
                className="block text-lg font-semibold text-gray-700 mb-2"
                htmlFor="password"
              >
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg
                    className="h-5 w-5 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <input
                  className="block w-full pl-10 pr-12 py-4 rounded-xl border-2 border-gray-200 bg-gray-50 text-gray-800 placeholder-gray-500 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 focus:bg-white transition-all duration-200 text-lg"
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <div
                  className="absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <FiEyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600 transition-colors" />
                  ) : (
                    <FiEye className="h-5 w-5 text-gray-400 hover:text-gray-600 transition-colors" />
                  )}
                </div>
              </div>
              <p className="mt-2 text-sm text-gray-500">
                Password should be at least 6 characters long
              </p>
            </div>

            {/* Register Button */}
            <button
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold py-4 px-6 rounded-xl text-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none cursor-pointer"
              type="submit"
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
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
                  Creating Account...
                </div>
              ) : (
                <div className="flex items-center justify-center">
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
                      d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                    />
                  </svg>
                  Create Account
                </div>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-center text-gray-600">
              Already have an account?{" "}
              <button
                onClick={() => {
                  if (typeof window !== "undefined") {
                    const urlParams = new URLSearchParams(
                      window.location.search
                    );
                    const isInvite = urlParams.get("invite");
                    const redirectUrl = urlParams.get("redirect");
                    if (isInvite && redirectUrl) {
                      router.push(
                        `/login?invite=${isInvite}&redirect=${redirectUrl}`
                      );
                    } else {
                      router.push("/login");
                    }
                  } else {
                    router.push("/login");
                  }
                }}
                className="text-emerald-600 hover:text-emerald-700 font-semibold transition-colors cursor-pointer"
              >
                Sign in here
              </button>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8">
          <p className="text-sm text-gray-500">
            By creating an account, you agree to our Terms of Service and
            Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
