const Loading = () => {
  return (
    <div className="fixed inset-0 bg-gradient-to-br from-indigo-900/90 via-purple-900/90 to-pink-900/90 backdrop-blur-sm flex justify-center items-center z-50 transition-colors duration-300 px-4">
      <div className="text-center max-w-sm mx-auto">
        {/* Main Loading Animation */}
        <div className="relative mb-6 sm:mb-8">
          {/* Outer Ring */}
          <div className="animate-spin rounded-full h-20 w-20 sm:h-24 sm:w-24 border-4 border-transparent border-t-white border-r-white mx-auto"></div>

          {/* Inner Ring */}
          <div
            className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 animate-spin rounded-full h-17 w-17 sm:h-20 sm:w-20 border-4 border-transparent border-b-yellow-400 border-l-yellow-400"
            style={{ animationDirection: "reverse", animationDuration: "1.5s" }}
          ></div>

          {/* Center Dot */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full animate-pulse"></div>
        </div>

        {/* Loading Text */}
        <div className="text-white text-center">
          <h2 className="text-xl sm:text-2xl font-bold mb-2 animate-pulse">
            Loading...
          </h2>
          <p className="text-blue-200 text-base sm:text-lg">
            Please wait while we prepare your content
          </p>
        </div>

        {/* Floating Dots Animation */}
        <div className="flex justify-center space-x-2 mt-4 sm:mt-6">
          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-blue-400 rounded-full animate-bounce"></div>
          <div
            className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-purple-400 rounded-full animate-bounce"
            style={{ animationDelay: "0.1s" }}
          ></div>
          <div
            className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-pink-400 rounded-full animate-bounce"
            style={{ animationDelay: "0.2s" }}
          ></div>
        </div>

        {/* Progress Bar */}
        <div className="mt-6 sm:mt-8 w-48 sm:w-64 mx-auto">
          <div className="bg-white/20 rounded-full h-2 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 h-full rounded-full animate-pulse"></div>
          </div>
        </div>

        {/* Decorative Elements - Hidden on mobile for cleaner look */}
        <div className="hidden sm:block absolute top-20 left-20 w-2 h-2 bg-blue-300 rounded-full animate-ping opacity-75"></div>
        <div
          className="hidden sm:block absolute top-32 right-32 w-3 h-3 bg-purple-300 rounded-full animate-ping opacity-50"
          style={{ animationDelay: "0.5s" }}
        ></div>
        <div
          className="hidden sm:block absolute bottom-40 left-32 w-2 h-2 bg-pink-300 rounded-full animate-ping opacity-60"
          style={{ animationDelay: "1s" }}
        ></div>
        <div
          className="hidden sm:block absolute bottom-20 right-20 w-3 h-3 bg-yellow-300 rounded-full animate-ping opacity-40"
          style={{ animationDelay: "1.5s" }}
        ></div>
      </div>
    </div>
  );
};

export default Loading;
