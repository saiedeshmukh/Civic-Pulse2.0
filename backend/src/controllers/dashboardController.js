const mongoose = require("mongoose");
const Issue = require("../models/Issue");
const User = require("../models/User");
const Department = require("../models/Department");
const Poll = require("../models/Poll");
const Notification = require("../models/Notification");
const { asyncHandler } = require("../middleware/errorHandler");

// GET /api/dashboard/public — Real DB metrics for landing page
const getPublicSummary = asyncHandler(async (req, res) => {
  const [
    issueStats,
    activeDepartments,
    activePolls,
    citizenCount,
    recentIssues
  ] = await Promise.all([
    Issue.aggregate([
      {
        $facet: {
          total: [{ $count: "count" }],
          resolved: [{ $match: { status: "Resolved" } }, { $count: "count" }],
          categories: [
            { $group: { _id: "$category", count: { $sum: 1 } } },
            { $sort: { count: -1 } }
          ]
        }
      }
    ]),
    Department.countDocuments({ isActive: true }),
    Poll.countDocuments({ status: "active" }),
    User.countDocuments({ role: "citizen" }),
    Issue.find()
      .select("trackingId title category location status upvotes createdAt")
      .populate("assignedDepartment", "name code")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean()
  ]);

  const facet = issueStats[0] || {};
  const totalIssues = facet.total?.[0]?.count || 0;
  const resolvedIssues = facet.resolved?.[0]?.count || 0;
  const categoryBreakdown = facet.categories || [];
  const resolutionRate =
    totalIssues > 0 ? Math.round((resolvedIssues / totalIssues) * 100) : 0;

  res.set("Cache-Control", "public, max-age=10, stale-while-revalidate=20");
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
    myIssueStats,
    unreadNotifications,
    activePolls,
    recentMyIssues,
    communityTotal
  ] = await Promise.all([
    Issue.aggregate([
      { $match: { reportedBy: userId } },
      {
        $facet: {
          total: [{ $count: "count" }],
          resolved: [{ $match: { status: "Resolved" } }, { $count: "count" }],
          inProgress: [
            { $match: { status: { $in: ["Assigned", "In Progress", "Under Review"] } } },
            { $count: "count" }
          ],
          pending: [{ $match: { status: "Pending" } }, { $count: "count" }]
        }
      }
    ]),
    Notification.countDocuments({ user: userId, read: false }),
    Poll.countDocuments({ status: "active" }),
    Issue.find({ reportedBy: userId })
      .select("-statusHistory")
      .populate("assignedDepartment", "name code")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Issue.countDocuments()
  ]);

  const facet = myIssueStats[0] || {};
  res.status(200).json({
    success: true,
    data: {
      stats: {
        myTotal: facet.total?.[0]?.count || 0,
        myResolved: facet.resolved?.[0]?.count || 0,
        myInProgress: facet.inProgress?.[0]?.count || 0,
        myPending: facet.pending?.[0]?.count || 0,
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
    issueAgg,
    userAgg,
    departmentCount,
    activePolls,
    recentIssues
  ] = await Promise.all([
    Issue.aggregate([
      {
        $facet: {
          total: [{ $count: "count" }],
          statusBreakdown: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          categoryBreakdown: [
            { $group: { _id: "$category", count: { $sum: 1 } } },
            { $sort: { count: -1 } }
          ],
          priorityBreakdown: [{ $group: { _id: "$priority", count: { $sum: 1 } } }]
        }
      }
    ]),
    User.aggregate([
      {
        $facet: {
          total: [{ $count: "count" }],
          byRole: [{ $group: { _id: "$role", count: { $sum: 1 } } }]
        }
      }
    ]),
    Department.countDocuments(),
    Poll.countDocuments({ status: "active" }),
    Issue.find()
      .select("-statusHistory")
      .populate("reportedBy", "name email")
      .populate("assignedDepartment", "name code")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean()
  ]);

  const iFacet = issueAgg[0] || {};
  const statusBreakdown = iFacet.statusBreakdown || [];
  const categoryBreakdown = iFacet.categoryBreakdown || [];
  const priorityBreakdown = iFacet.priorityBreakdown || [];
  const statusMap = Object.fromEntries(statusBreakdown.map((s) => [s._id, s.count]));
  const totalIssues = iFacet.total?.[0]?.count || 0;
  const resolvedIssues = statusMap["Resolved"] || 0;
  const pendingIssues = statusMap["Pending"] || 0;
  const inProgressIssues =
    (statusMap["Under Review"] || 0) +
    (statusMap["Assigned"] || 0) +
    (statusMap["In Progress"] || 0);

  const uFacet = userAgg[0] || {};
  const roleMap = Object.fromEntries((uFacet.byRole || []).map((r) => [r._id, r.count]));
  const totalUsers = uFacet.total?.[0]?.count || 0;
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
        citizenCount: roleMap["citizen"] || 0,
        departmentUserCount: roleMap["department"] || 0,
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

  const deptObjectId = mongoose.Types.ObjectId.isValid(deptId)
    ? new mongoose.Types.ObjectId(deptId)
    : deptId;

  const [deptAgg, unreadNotifications, recentIssues, department] =
    await Promise.all([
      Issue.aggregate([
        { $match: { assignedDepartment: deptObjectId } },
        {
          $facet: {
            total: [{ $count: "count" }],
            byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }]
          }
        }
      ]),
      Notification.countDocuments({ user: req.user._id, read: false }),
      Issue.find({ assignedDepartment: deptId })
        .select("-statusHistory")
        .populate("reportedBy", "name email ward")
        .populate("assignedDepartment", "name code")
        .sort({ updatedAt: -1 })
        .limit(6)
        .lean(),
      Department.findById(deptId).lean()
    ]);

  const dFacet = deptAgg[0] || {};
  const sMap = Object.fromEntries((dFacet.byStatus || []).map((s) => [s._id, s.count]));
  const total = dFacet.total?.[0]?.count || 0;

  res.status(200).json({
    success: true,
    data: {
      department,
      stats: {
        total,
        assigned: sMap["Assigned"] || 0,
        inProgress: sMap["In Progress"] || 0,
        resolved: sMap["Resolved"] || 0,
        unreadNotifications
      },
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
