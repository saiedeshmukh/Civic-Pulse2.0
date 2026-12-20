const express = require("express");
const {
  chatWithSarthi,
  analyzeIssueImage,
  getSessionHistory,
  clearSessionHistory,
  getAiHealth
} = require("../controllers/aiController");
const { protect, optionalProtect } = require("../middleware/auth");
const upload = require("../middleware/upload");
const { createAiRateLimiter } = require("../middleware/aiRateLimit");

const router = express.Router();
const aiRateLimit = createAiRateLimiter();

router.get("/health", getAiHealth);
router.post("/chat", optionalProtect, aiRateLimit, upload.single("image"), chatWithSarthi);
router.post("/analyze-image", protect, aiRateLimit, upload.single("image"), analyzeIssueImage);
router.get("/sessions/:sessionKey", optionalProtect, getSessionHistory);
router.delete("/sessions/:sessionKey", optionalProtect, clearSessionHistory);

module.exports = router;
