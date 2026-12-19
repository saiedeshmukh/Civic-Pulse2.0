const Issue = require("../models/Issue");
const User = require("../models/User");
const Department = require("../models/Department");
const Poll = require("../models/Poll");
const Notification = require("../models/Notification");
const { asyncHandler } = require("../middleware/errorHandler");

// GET /api/dashboard/public — Real DB metrics for landing page
const getPublicSummary = asyncHandler(async (req, res) => {
  const [
    totalIssues,
    resolvedIssues,
    activeDepartments,
    activePolls,
    citizenCount,
    categoryBreakdown,
    recentIssues
  ] = await Promise.all([
    Issue.countDocuments(),
    Issue.countDocuments({ status: "Resolved" }),
    Department.countDocuments({ isActive: true }),
    Poll.countDocuments({ status: "active" }),
    User.countDocuments({ role: "citizen" }),
    Issue.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    Issue.find()
      .select("trackingId title category location status upvotes createdAt")
      .populate("assignedDepartment", "name code")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean()
  ]);

  const resolutionRate =
    totalIssues > 0 ? Math.round((resolvedIssues / totalIssues) * 100) : 0;

  res.status(200).json({
    success: true,
    data: {
      totalIssues,
      resolvedIssues,
      openIssues: totalIssues - resolvedIssues,
      resolutionRate,
      activeDepartments,
      activePolls,
      citizenCount,
      categoryBreakdown: categoryBreakdown.map((c) => ({
        category: c._id,
        count: c.count
      })),
      recentIssues
    }
  });
});

// GET /api/dashboard/citizen
const getCitizenDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [
    myTotal,
    myResolved,
    myInProgress,
    myPending,
    unreadNotifications,
    activePolls,
    recentMyIssues,
    communityTotal
  ] = await Promise.all([
    Issue.countDocuments({ reportedBy: userId }),
    Issue.countDocuments({ reportedBy: userId, status: "Resolved" }),
    Issue.countDocuments({
      reportedBy: userId,
      status: { $in: ["Assigned", "In Progress", "Under Review"] }
    }),
    Issue.countDocuments({ reportedBy: userId, status: "Pending" }),
    Notification.countDocuments({ user: userId, read: false }),
    Poll.countDocuments({ status: "active" }),
    Issue.find({ reportedBy: userId })
      .populate("assignedDepartment", "name code")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Issue.countDocuments()
  ]);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        myTotal,
        myResolved,
        myInProgress,
        myPending,
        unreadNotifications,
        activePolls,
        communityTotal
      },
      recentIssues: recentMyIssues
    }
  });
});

// GET /api/dashboard/admin
const getAdminDashboard = asyncHandler(async (req, res) => {
  const [
    totalIssues,
    resolvedIssues,
    pendingIssues,
    inProgressIssues,
    totalUsers,
    citizenCount,
    departmentUserCount,
    departmentCount,
    activePolls,
    statusBreakdown,
    categoryBreakdown,
    priorityBreakdown,
    recentIssues
  ] = await Promise.all([
    Issue.countDocuments(),
    Issue.countDocuments({ status: "Resolved" }),
    Issue.countDocuments({ status: "Pending" }),
    Issue.countDocuments({ status: { $in: ["Under Review", "Assigned", "In Progress"] } }),
    User.countDocuments(),
    User.countDocuments({ role: "citizen" }),
    User.countDocuments({ role: "department" }),
    Department.countDocuments(),
    Poll.countDocuments({ status: "active" }),
    Issue.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]),
    Issue.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    Issue.aggregate([
      { $group: { _id: "$priority", count: { $sum: 1 } } }
    ]),
    Issue.find()
      .populate("reportedBy", "name email")
      .populate("assignedDepartment", "name code")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean()
  ]);

  const resolutionRate =
    totalIssues > 0 ? Math.round((resolvedIssues / totalIssues) * 100) : 0;

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalIssues,
        resolvedIssues,
        pendingIssues,
        inProgressIssues,
        resolutionRate,
        totalUsers,
        citizenCount,
        departmentUserCount,
        departmentCount,
        activePolls
      },
      statusBreakdown: statusBreakdown.map((s) => ({ status: s._id, count: s.count })),
      categoryBreakdown: categoryBreakdown.map((c) => ({ category: c._id, count: c.count })),
      priorityBreakdown: priorityBreakdown.map((p) => ({ priority: p._id, count: p.count })),
      recentIssues
    }
  });
});

// GET /api/dashboard/department
const getDepartmentDashboard = asyncHandler(async (req, res) => {
  const deptId = req.user.department?._id || req.user.department;
  if (!deptId) {
    return res.status(200).json({
      success: true,
      data: {
        department: null,
        stats: { total: 0, assigned: 0, inProgress: 0, resolved: 0, unreadNotifications: 0 },
        recentIssues: []
      }
    });
  }

  const [total, assigned, inProgress, resolved, unreadNotifications, recentIssues, department] =
    await Promise.all([
      Issue.countDocuments({ assignedDepartment: deptId }),
      Issue.countDocuments({ assignedDepartment: deptId, status: "Assigned" }),
      Issue.countDocuments({ assignedDepartment: deptId, status: "In Progress" }),
      Issue.countDocuments({ assignedDepartment: deptId, status: "Resolved" }),
      Notification.countDocuments({ user: req.user._id, read: false }),
      Issue.find({ assignedDepartment: deptId })
        .populate("reportedBy", "name email ward")
        .populate("assignedDepartment", "name code")
        .sort({ updatedAt: -1 })
        .limit(6)
        .lean(),
      Department.findById(deptId).lean()
    ]);

  res.status(200).json({
    success: true,
    data: {
      department,
      stats: { total, assigned, inProgress, resolved, unreadNotifications },
      recentIssues
    }
  });
});

module.exports = {
  getPublicSummary,
  getCitizenDashboard,
  getAdminDashboard,
  getDepartmentDashboard
};
