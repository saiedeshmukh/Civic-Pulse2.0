const express = require("express");
const fs = require("fs");
const multer = require("multer");
const path = require("path");

const Issue = require("../models/Issue");
const Notification = require("../models/notification");

const {
  protect,
  optionalProtect,
  adminOnly
} = require("../middleware/authMiddleware");

const router = express.Router();

const uploadsDir = path.join(__dirname, "../uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },

  filename: (req, file, cb) => {
    cb(
      null,
      Date.now() + "-" + file.originalname.replace(/\s+/g, "_")
    );
  }
});

const upload = multer({
  storage
});

// CREATE ISSUE (Optional auth: records user if logged in, otherwise allows guest)
router.post(
  "/",
  optionalProtect,
  upload.single("image"),
  async (req, res) => {
    try {
      const {
        title,
        category,
        description,
        location,
        ward,
        imageUrl
      } = req.body;

      if (!title || !category || !description || !location) {
        return res.status(400).json({
          message: "Please fill all required fields"
        });
      }

      const imagePath = req.file
        ? `/uploads/${req.file.filename}`
        : imageUrl || req.body.image || "";

      const issue = await Issue.create({
        title,
        category,
        description,
        location,
        ward: ward || "",
        image: imagePath,
        imageUrl: imagePath,
        reportedBy: req.user ? req.user._id : null
      });

      if (req.user) {
        await Notification.create({
          user: req.user._id,
          issue: issue._id,
          message: `Your issue ${issue.trackingId} has been received.`
        });
      }

      res.status(201).json(issue);
    } catch (error) {
      res.status(500).json({
        message: error.message
      });
    }
  }
);

// GET ALL ISSUES
router.get("/", async (req, res) => {
  try {
    const {
      category,
      status,
      search
    } = req.query;

    let query = {};

    if (category && category !== "All") {
      query.category = category;
    }

    if (status && status !== "All") {
      query.status = status;
    }

    if (search) {
      query.$or = [
        {
          title: {
            $regex: search,
            $options: "i"
          }
        },
        {
          location: {
            $regex: search,
            $options: "i"
          }
        },
        {
          trackingId: {
            $regex: search,
            $options: "i"
          }
        },
        {
          complaintId: {
            $regex: search,
            $options: "i"
          }
        }
      ];
    }

    const issues = await Issue.find(query)
      .populate("reportedBy", "name email")
      .sort({ createdAt: -1 });

    res.json(issues);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// MY ISSUES (Supports both /my-issues and /my/issues)
const getMyIssues = async (req, res) => {
  try {
    const issues = await Issue.find({
      reportedBy: req.user._id
    }).sort({
      createdAt: -1
    });

    res.json(issues);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

router.get("/my-issues", protect, getMyIssues);
router.get("/my/issues", protect, getMyIssues);

// GET SINGLE ISSUE
router.get("/:id", async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id)
      .populate("reportedBy", "name email");

    if (!issue) {
      return res.status(404).json({
        message: "Issue not found"
      });
    }

    res.json(issue);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// UPVOTE ISSUE (PATCH /:id/upvote)
router.patch("/:id/upvote", async (req, res) => {
  try {
    const issue = await Issue.findByIdAndUpdate(
      req.params.id,
      { $inc: { upvotes: 1 } },
      { returnDocument: "after" }
    );

    if (!issue) {
      return res.status(404).json({
        message: "Issue not found"
      });
    }

    res.json(issue);
  } catch (error) {
    res.status(500).json({
      message: "Failed to upvote issue"
    });
  }
});

// SUPPORT ISSUE (POST /:id/support)
router.post(
  "/:id/support",
  protect,
  async (req, res) => {
    try {
      const issue = await Issue.findById(req.params.id);

      if (!issue) {
        return res.status(404).json({
          message: "Issue not found"
        });
      }

      const userIdStr = req.user._id.toString();
      const alreadySupported = issue.supporters.some(
        (userId) => userId.toString() === userIdStr
      );

      if (alreadySupported) {
        issue.supporters = issue.supporters.filter(
          (userId) => userId.toString() !== userIdStr
        );
      } else {
        issue.supporters.push(req.user._id);
      }

      issue.upvotes = issue.supporters.length;
      await issue.save();

      res.json(issue);
    } catch (error) {
      res.status(500).json({
        message: error.message
      });
    }
  }
);

// UPDATE ISSUE STATUS — ADMIN
router.put(
  "/:id/status",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const {
        status,
        department
      } = req.body;

      const issue = await Issue.findById(req.params.id);

      if (!issue) {
        return res.status(404).json({
          message: "Issue not found"
        });
      }

      issue.status = status;

      if (department) {
        issue.department = department;
      }

      await issue.save();

      if (issue.reportedBy) {
        await Notification.create({
          user: issue.reportedBy,
          issue: issue._id,
          message: `Your issue ${issue.trackingId} is now ${status}.`
        });
      }

      res.json(issue);
    } catch (error) {
      res.status(500).json({
        message: error.message
      });
    }
  }
);

module.exports = router;