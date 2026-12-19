const express = require("express");
const {
  createIssue,
  getIssues,
  getMyIssues,
  getAssignedIssues,
  getIssueById,
  updateIssue,
  assignDepartment,
  updateStatus,
  toggleSupport,
  deleteIssue
} = require("../controllers/issueController");
const { protect, authorize } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

// Specific routes BEFORE /:id
router.get("/my", protect, getMyIssues);
router.get("/my-issues", protect, getMyIssues);
router.get("/assigned", protect, authorize("department", "admin"), getAssignedIssues);

router.get("/", getIssues);
router.get("/:id", getIssueById);

router.post("/", protect, upload.single("image"), createIssue);
router.put("/:id", protect, updateIssue);
router.put("/:id/assign", protect, authorize("admin"), assignDepartment);
router.put("/:id/status", protect, authorize("admin", "department"), updateStatus);
router.post("/:id/support", protect, toggleSupport);
router.delete("/:id", protect, deleteIssue);

module.exports = router;
