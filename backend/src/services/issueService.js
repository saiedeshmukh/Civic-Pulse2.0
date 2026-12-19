const crypto = require("crypto");
const Department = require("../models/Department");
const Issue = require("../models/Issue");
const { isValidTransition } = require("../constants/issueWorkflow");

async function generateTrackingId() {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 10; attempt++) {
    const suffix = crypto.randomInt(1000, 9999);
    const trackingId = `CP-${year}-${suffix}`;
    const exists = await Issue.exists({ trackingId });
    if (!exists) return trackingId;
  }
  return `CP-${year}-${Date.now().toString().slice(-6)}`;
}

async function findDepartmentForCategory(category) {
  if (!category) return null;
  const dept = await Department.findOne({
    isActive: true,
    categories: category
  }).select("_id name code");
  return dept || null;
}

function validateStatusTransition(fromStatus, toStatus) {
  return isValidTransition(fromStatus, toStatus);
}

module.exports = {
  generateTrackingId,
  findDepartmentForCategory,
  validateStatusTransition
};
