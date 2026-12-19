const express = require("express");
const {
  getPublicSummary,
  getCitizenDashboard,
  getAdminDashboard,
  getDepartmentDashboard
} = require("../controllers/dashboardController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.get("/public", getPublicSummary);
router.get("/citizen", protect, authorize("citizen", "admin"), getCitizenDashboard);
router.get("/admin", protect, authorize("admin"), getAdminDashboard);
router.get("/department", protect, authorize("department", "admin"), getDepartmentDashboard);

module.exports = router;
