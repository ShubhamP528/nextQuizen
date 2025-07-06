"use client";

import Link from "next/link";
import Image from "next/image";

const HomePage = () => {
  return (
    <div className="bg-gray-50 text-gray-800">
      {/* Hero Section */}
      <section className="text-center py-20 bg-indigo-600 text-white">
        <div className="container mx-auto">
          <h1 className="text-5xl font-extrabold mb-4">Welcome to QuizApp</h1>
          <p className="text-xl mb-8">
            Create, share, and play quizzes on any topic.
          </p>
          <Link
            href="/quizzes"
            className="bg-white text-indigo-600 font-bold py-3 px-8 rounded-full text-lg hover:bg-gray-200"
          >
            Get Started
          </Link>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="container mx-auto text-center">
          <h2 className="text-4xl font-bold mb-12">Features</h2>
          <div className="grid md:grid-cols-3 gap-12">
            <div className="feature-card">
              <Image
                src="https://apptraitsolutions.com/wp-content/uploads/2021/01/C88IZyEo7g-1.jpg"
                alt="Create Quizzes"
                width={600}
                height={400}
                className="rounded-lg mb-4"
              />
              <h3 className="text-2xl font-bold mb-2">Create Quizzes</h3>
              <p>
                Easily create your own quizzes with our intuitive quiz builder.
              </p>
            </div>
            <div className="feature-card">
              <Image
                src="https://apptraitsolutions.com/wp-content/uploads/2021/01/C88IZyEo7g-1.jpg"
                alt="AI-Powered Generation"
                width={600}
                height={400}
                className="rounded-lg mb-4"
              />
              <h3 className="text-2xl font-bold mb-2">AI-Powered Generation</h3>
              <p>
                Generate quizzes on any topic in seconds with our powerful AI.
              </p>
            </div>
            <div className="feature-card">
              <Image
                src="https://apptraitsolutions.com/wp-content/uploads/2021/01/C88IZyEo7g-1.jpg"
                alt="Compete on Leaderboards"
                width={600}
                height={400}
                className="rounded-lg mb-4"
              />
              <h3 className="text-2xl font-bold mb-2">
                Compete on Leaderboards
              </h3>
              <p>
                Test your knowledge and climb the leaderboards for each quiz.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="py-20 bg-gray-800 text-white">
        <div className="container mx-auto text-center">
          <h2 className="text-4xl font-bold mb-4">
            Ready to test your knowledge?
          </h2>
          <p className="text-xl mb-8">
            Browse our collection of quizzes or create your own.
          </p>
          <Link
            href="/quizzes"
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-full text-lg"
          >
            Explore Quizzes
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
