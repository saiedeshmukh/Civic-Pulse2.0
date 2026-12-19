const express = require("express");
const Poll = require("../models/poll");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// GET all polls
router.get("/", async (req, res) => {
  try {
    const polls = await Poll.find().sort({ createdAt: -1 });
    res.json(polls);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CREATE a poll (Admin only)
router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const { question, options } = req.body;

    if (!question || !options || !Array.isArray(options) || options.length < 2) {
      return res.status(400).json({
        message: "Poll must have a question and at least 2 options"
      });
    }

    const poll = await Poll.create({
      question,
      options: options.map((option) => ({
        text: typeof option === "string" ? option : option.text,
        votes: []
      })),
      createdBy: req.user._id
    });

    res.status(201).json(poll);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// VOTE in a poll (Authenticated citizens)
router.post("/:id/vote/:optionIndex", protect, async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.id);

    if (!poll) {
      return res.status(404).json({ message: "Poll not found" });
    }

    const optIndex = parseInt(req.params.optionIndex, 10);
    if (isNaN(optIndex) || optIndex < 0 || optIndex >= poll.options.length) {
      return res.status(400).json({ message: "Invalid option index" });
    }

    const userIdStr = req.user._id.toString();

    // Check if citizen already voted in any option of this poll
    const alreadyVoted = poll.options.some((option) =>
      option.votes.some((vote) => vote.toString() === userIdStr)
    );

    if (alreadyVoted) {
      return res.status(400).json({
        message: "You have already voted in this poll"
      });
    }

    poll.options[optIndex].votes.push(req.user._id);
    await poll.save();

    res.json(poll);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;