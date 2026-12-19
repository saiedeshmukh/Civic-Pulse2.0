const Poll = require("../models/Poll");
const { notifyRole } = require("../services/notificationService");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

function formatPoll(poll, userId = null) {
  const obj = poll.toObject ? poll.toObject() : poll;
  const userIdStr = userId ? String(userId) : null;
  let totalVotes = 0;
  let userVotedOptionIndex = null;

  const options = obj.options.map((opt, idx) => {
    const count = Array.isArray(opt.votes) ? opt.votes.length : 0;
    totalVotes += count;
    if (
      userIdStr &&
      Array.isArray(opt.votes) &&
      opt.votes.some((v) => String(v) === userIdStr)
    ) {
      userVotedOptionIndex = idx;
    }
    return {
      _id: opt._id,
      text: opt.text,
      voteCount: count
    };
  });

  return {
    _id: obj._id,
    question: obj.question,
    description: obj.description,
    category: obj.category,
    status: obj.status,
    closesAt: obj.closesAt,
    createdBy: obj.createdBy,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    totalVotes,
    hasVoted: userVotedOptionIndex !== null,
    userVotedOptionIndex,
    options: options.map((opt) => ({
      ...opt,
      percentage: totalVotes > 0 ? Math.round((opt.voteCount / totalVotes) * 100) : 0
    }))
  };
}

// GET /api/polls — Public/Auth
const getPolls = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const query = {};
  if (status && status !== "All") query.status = status;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), "i");
    query.$or = [{ question: regex }, { description: regex }, { category: regex }];
  }

  const polls = await Poll.find(query)
    .populate("createdBy", "name role")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: polls.map((p) => formatPoll(p, req.user?._id))
  });
});

// GET /api/polls/:id
const getPollById = asyncHandler(async (req, res) => {
  const poll = await Poll.findById(req.params.id).populate("createdBy", "name role");
  if (!poll) throw new AppError("Poll not found.", 404);

  res.status(200).json({
    success: true,
    data: formatPoll(poll, req.user?._id)
  });
});

// POST /api/polls (Admin only)
const createPoll = asyncHandler(async (req, res) => {
  const { question, description, category, options, status = "active", closesAt } = req.body;

  if (!question || !Array.isArray(options) || options.length < 2) {
    throw new AppError("Poll question and at least 2 options are required.", 400);
  }

  const normalizedOptions = options
    .map((o) => (typeof o === "string" ? o.trim() : o?.text?.trim()))
    .filter(Boolean);

  if (normalizedOptions.length < 2) {
    throw new AppError("Please provide at least 2 non-empty options.", 400);
  }

  const poll = await Poll.create({
    question: question.trim(),
    description: description ? description.trim() : "",
    category: category ? category.trim() : "General",
    options: normalizedOptions.map((text) => ({ text, votes: [] })),
    createdBy: req.user._id,
    status: status === "closed" ? "closed" : "active",
    closesAt: closesAt || null
  });

  if (poll.status === "active") {
    await notifyRole("citizen", {
      poll: poll._id,
      type: "POLL_CREATED",
      title: "New Community Poll",
      message: `Share your vote: "${poll.question}"`
    });
  }

  const populated = await Poll.findById(poll._id).populate("createdBy", "name role");

  res.status(201).json({
    success: true,
    message: "Poll created successfully.",
    data: formatPoll(populated, req.user._id)
  });
});

// PUT /api/polls/:id (Admin only)
const updatePoll = asyncHandler(async (req, res) => {
  const { question, description, category, status, closesAt } = req.body;
  const poll = await Poll.findById(req.params.id);
  if (!poll) throw new AppError("Poll not found.", 404);

  if (question !== undefined) poll.question = question.trim();
  if (description !== undefined) poll.description = description.trim();
  if (category !== undefined) poll.category = category.trim();
  if (status !== undefined) {
    if (!["active", "closed"].includes(status)) {
      throw new AppError('Status must be "active" or "closed".', 400);
    }
    poll.status = status;
  }
  if (closesAt !== undefined) poll.closesAt = closesAt || null;

  await poll.save();
  const populated = await Poll.findById(poll._id).populate("createdBy", "name role");

  res.status(200).json({
    success: true,
    message: "Poll updated successfully.",
    data: formatPoll(populated, req.user._id)
  });
});

// POST /api/polls/:id/vote — Prevents duplicate voting atomically
const voteInPoll = asyncHandler(async (req, res) => {
  const optIndex =
    req.params.optionIndex !== undefined
      ? parseInt(req.params.optionIndex, 10)
      : parseInt(req.body.optionIndex, 10);

  const poll = await Poll.findById(req.params.id);
  if (!poll) throw new AppError("Poll not found.", 404);

  if (poll.status !== "active") {
    throw new AppError("This poll is closed and no longer accepting votes.", 400);
  }
  if (poll.closesAt && new Date(poll.closesAt) < new Date()) {
    throw new AppError("This poll has expired.", 400);
  }
  if (Number.isNaN(optIndex) || optIndex < 0 || optIndex >= poll.options.length) {
    throw new AppError("Invalid poll option selected.", 400);
  }

  const userIdStr = String(req.user._id);
  const alreadyVoted = poll.options.some((opt) =>
    opt.votes.some((v) => String(v) === userIdStr)
  );
  if (alreadyVoted) {
    throw new AppError("You have already voted in this poll.", 409);
  }

  poll.options[optIndex].votes.push(req.user._id);
  await poll.save();

  const populated = await Poll.findById(poll._id).populate("createdBy", "name role");

  res.status(200).json({
    success: true,
    message: "Your vote has been recorded.",
    data: formatPoll(populated, req.user._id)
  });
});

// DELETE /api/polls/:id (Admin only)
const deletePoll = asyncHandler(async (req, res) => {
  const deleted = await Poll.findByIdAndDelete(req.params.id);
  if (!deleted) throw new AppError("Poll not found.", 404);

  res.status(200).json({
    success: true,
    message: "Poll deleted successfully."
  });
});

module.exports = {
  getPolls,
  getPollById,
  createPoll,
  updatePoll,
  voteInPoll,
  deletePoll
};
