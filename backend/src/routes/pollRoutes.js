const express = require("express");
const {
  getPolls,
  getPollById,
  createPoll,
  updatePoll,
  voteInPoll,
  deletePoll
} = require("../controllers/pollController");
const { protect, optionalProtect, authorize } = require("../middleware/auth");

const router = express.Router();

router.get("/", optionalProtect, getPolls);
router.get("/:id", optionalProtect, getPollById);
router.post("/", protect, authorize("admin"), createPoll);
router.put("/:id", protect, authorize("admin"), updatePoll);
router.post("/:id/vote", protect, voteInPoll);
router.post("/:id/vote/:optionIndex", protect, voteInPoll);
router.delete("/:id", protect, authorize("admin"), deletePoll);

module.exports = router;
