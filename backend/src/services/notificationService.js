const Notification = require("../models/Notification");
const User = require("../models/User");

async function createNotification({ user, issue = null, poll = null, type = "SYSTEM", title, message }) {
  if (!user) return null;
  return Notification.create({
    user,
    issue,
    poll,
    type,
    title,
    message
  });
}

async function notifyRole(role, payload) {
  const users = await User.find({ role, isActive: true }).select("_id").lean();
  if (!users.length) return [];
  const docs = users.map((u) => ({
    user: u._id,
    issue: payload.issue || null,
    poll: payload.poll || null,
    type: payload.type || "SYSTEM",
    title: payload.title,
    message: payload.message
  }));
  return Notification.insertMany(docs);
}

async function notifyDepartment(departmentId, payload) {
  if (!departmentId) return [];
  const users = await User.find({
    role: "department",
    department: departmentId,
    isActive: true
  })
    .select("_id")
    .lean();
  if (!users.length) return [];
  const docs = users.map((u) => ({
    user: u._id,
    issue: payload.issue || null,
    poll: payload.poll || null,
    type: payload.type || "ISSUE_ASSIGNED",
    title: payload.title,
    message: payload.message
  }));
  return Notification.insertMany(docs);
}

module.exports = {
  createNotification,
  notifyRole,
  notifyDepartment
};
