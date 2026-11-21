import "server-only";

/**
 * Centralised, validated access to server environment variables.
 * Fails fast with a clear message instead of a cryptic runtime error deep in a request.
 */
function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  get mongoUri() {
    return required("MONGODB_URI");
  },
  get jwtSecret() {
    const secret = required("JWT_SECRET");
    if (process.env.NODE_ENV === "production" && secret.length < 32) {
      throw new Error("JWT_SECRET must be at least 32 characters in production");
    }
    return secret;
  },
  get appUrl() {
    return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  },
  get geminiApiKey() {
    return process.env.GEMINI_API_KEY || "";
  },
  get geminiModel() {
    return process.env.GEMINI_MODEL || "gemini-2.5-flash";
  },
  isProd: process.env.NODE_ENV === "production",
};
