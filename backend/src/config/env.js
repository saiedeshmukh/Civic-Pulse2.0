const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const env = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || "development",
  MONGO_URI: (
    process.env.MONGO_URI ||
    process.env.MONGODB_URI ||
    "mongodb://127.0.0.1:27017/civicpulse"
  ).trim(),
  MONGO_SERVER_SELECTION_TIMEOUT_MS: Math.max(
    3000,
    Number(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS) || 10000
  ),
  MONGO_IP_FAMILY:
    process.env.MONGO_IP_FAMILY === "4" || process.env.MONGO_IP_FAMILY === "6"
      ? Number(process.env.MONGO_IP_FAMILY)
      : 0,
  ALLOW_MEMORY_DB_FALLBACK: process.env.ALLOW_MEMORY_DB_FALLBACK === "true",
  JWT_SECRET: process.env.JWT_SECRET || "civicpulse_dev_secret_change_me",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:3000",

  // Hybrid AI Orchestrator (NVIDIA Nemotron 3 Ultra + Google Gemini + Tavily)
  NVIDIA_API_KEY: process.env.NVIDIA_API_KEY || "",
  NVIDIA_BASE_URL: (process.env.NVIDIA_BASE_URL || "https://integrate.api.nvidia.com/v1").replace(/\/+$/, ""),
  NVIDIA_MODEL: process.env.NVIDIA_MODEL || "nvidia/nemotron-3-ultra-550b-a55b",
  NVIDIA_FALLBACK_MODEL:
    process.env.NVIDIA_FALLBACK_MODEL || "nvidia/nemotron-3.5-super-vl-120b-a12b",
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
  GEMINI_MODEL: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  GEMINI_FALLBACK_MODEL: process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite",
  TAVILY_API_KEY: process.env.TAVILY_API_KEY || "",
  AI_TIMEOUT_MS: Math.max(3000, Number(process.env.AI_TIMEOUT_MS) || 18000),
  AI_MAX_RETRIES: Math.min(3, Math.max(0, Number(process.env.AI_MAX_RETRIES ?? 1))),
  AI_RATE_LIMIT_WINDOW_MS: Math.max(10000, Number(process.env.AI_RATE_LIMIT_WINDOW_MS) || 60000),
  AI_RATE_LIMIT_MAX: Math.max(5, Number(process.env.AI_RATE_LIMIT_MAX) || 25)
};

module.exports = env;
