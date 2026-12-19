const bcrypt = require("bcryptjs");
const { connectDB, disconnectDB } = require("../config/db");
const User = require("../models/User");
const Department = require("../models/Department");
const Issue = require("../models/Issue");
const Notification = require("../models/Notification");
const Poll = require("../models/Poll");

const SEED_PASSWORD = "Password@123";

async function seedData() {
  console.log("Seeding Civic Pulse database...");

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  // 1. Seed 6 Departments (idempotent via unique code)
  const departmentDefs = [
    {
      name: "Roads & Infrastructure",
      code: "RDS",
      description: "Pothole repair, resurfacing, footpaths, and traffic signage.",
      email: "roads@civicpulse.gov",
      phone: "0253-2401001",
      categories: ["Roads"]
    },
    {
      name: "Sanitation & Waste Management",
      code: "SAN",
      description: "Garbage collection, street sweeping, and recycling drives.",
      email: "sanitation@civicpulse.gov",
      phone: "0253-2401002",
      categories: ["Garbage"]
    },
    {
      name: "Electrical & Streetlights",
      code: "ELC",
      description: "Public street lighting, poles, and outage restoration.",
      email: "electrical@civicpulse.gov",
      phone: "0253-2401003",
      categories: ["Streetlights"]
    },
    {
      name: "Water Supply",
      code: "WTR",
      description: "Drinking water pipelines, leak repairs, and pressure issues.",
      email: "water@civicpulse.gov",
      phone: "0253-2401004",
      categories: ["Water"]
    },
    {
      name: "Stormwater & Drainage",
      code: "DRN",
      description: "Drain desilting, culvert maintenance, and flood prevention.",
      email: "drainage@civicpulse.gov",
      phone: "0253-2401005",
      categories: ["Drainage"]
    },
    {
      name: "Parks & Public Safety",
      code: "PKS",
      description: "Neighborhood parks, tree trimming, and civic safety concerns.",
      email: "parks@civicpulse.gov",
      phone: "0253-2401006",
      categories: ["Parks", "Public Safety", "Other"]
    }
  ];

  const deptByCode = {};
  for (const def of departmentDefs) {
    const dept = await Department.findOneAndUpdate(
      { code: def.code },
      { $setOnInsert: def },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
    deptByCode[def.code] = dept;
  }

  // 2. Seed Users: 1 admin, 3 citizens, plus 1 department officer per key dept (linked to dept)
  const userDefs = [
    {
      name: "Municipal Admin",
      email: "admin@civicpulse.gov",
      role: "admin",
      ward: "Headquarters",
      location: "Civic Center",
      phone: "9800000001"
    },
    {
      name: "Aarav Kulkarni",
      email: "aarav@example.com",
      role: "citizen",
      ward: "Ward 12",
      location: "College Road",
      phone: "9800000101"
    },
    {
      name: "Neha Deshmukh",
      email: "neha@example.com",
      role: "citizen",
      ward: "Ward 8",
      location: "Greenwood Enclave",
      phone: "9800000102"
    },
    {
      name: "Rohan Mehta",
      email: "rohan@example.com",
      role: "citizen",
      ward: "Ward 5",
      location: "Riverside Colony",
      phone: "9800000103"
    },
    {
      name: "Priya Joshi (Roads Officer)",
      email: "roads.dept@civicpulse.gov",
      role: "department",
      ward: "Ward 12",
      location: "Public Works Yard",
      phone: "9800000201",
      department: deptByCode.RDS._id
    },
    {
      name: "Vikram Patil (Water Officer)",
      email: "water.dept@civicpulse.gov",
      role: "department",
      ward: "Ward 8",
      location: "Water Works Station",
      phone: "9800000202",
      department: deptByCode.WTR._id
    }
  ];

  const userByEmail = {};
  for (const def of userDefs) {
    const user = await User.findOneAndUpdate(
      { email: def.email },
      { $setOnInsert: { ...def, password: passwordHash, isActive: true } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
    userByEmail[def.email] = user;
  }

  // Link headUser on seeded departments if unset
  await Department.findByIdAndUpdate(deptByCode.RDS._id, {
    $set: { headUser: userByEmail["roads.dept@civicpulse.gov"]._id }
  });
  await Department.findByIdAndUpdate(deptByCode.WTR._id, {
    $set: { headUser: userByEmail["water.dept@civicpulse.gov"]._id }
  });

  const admin = userByEmail["admin@civicpulse.gov"];
  const aarav = userByEmail["aarav@example.com"];
  const neha = userByEmail["neha@example.com"];
  const rohan = userByEmail["rohan@example.com"];
  const roadsOfficer = userByEmail["roads.dept@civicpulse.gov"];
  const waterOfficer = userByEmail["water.dept@civicpulse.gov"];

  // 3. Seed 5 Realistic Civic Issues (idempotent via unique trackingId)
  const issueDefs = [
    {
      trackingId: "CP-2026-1001",
      title: "Deep pothole near College Road bus stop",
      category: "Roads",
      description:
        "A wide pothole has opened near the main bus stop on College Road, causing slow traffic and safety risk for two-wheelers during evenings.",
      location: "College Road, opposite Central Library",
      ward: "Ward 12",
      priority: "High",
      status: "In Progress",
      reportedBy: aarav._id,
      assignedDepartment: deptByCode.RDS._id,
      assignedTo: roadsOfficer._id,
      supporters: [aarav._id, neha._id, rohan._id],
      upvotes: 3,
      statusHistory: [
        { status: "Pending", note: "Report filed by citizen.", changedBy: aarav._id },
        { status: "Assigned", note: "Assigned to Roads & Infrastructure.", changedBy: admin._id },
        { status: "In Progress", note: "Cold-mix crew dispatched for patch work.", changedBy: roadsOfficer._id }
      ]
    },
    {
      trackingId: "CP-2026-1002",
      title: "Overflowing garbage bin outside Sector 4 market",
      category: "Garbage",
      description:
        "Waste bins behind the vegetable market have not been cleared for two days and are attracting stray animals.",
      location: "Sector 4 Market Lane",
      ward: "Ward 8",
      priority: "Medium",
      status: "Pending",
      reportedBy: neha._id,
      assignedDepartment: deptByCode.SAN._id,
      supporters: [neha._id, aarav._id],
      upvotes: 2,
      statusHistory: [
        { status: "Pending", note: "Report filed. Suggested department: Sanitation & Waste Management.", changedBy: neha._id }
      ]
    },
    {
      trackingId: "CP-2026-1003",
      title: "Non-working streetlights along Riverside walkway",
      category: "Streetlights",
      description:
        "Four consecutive streetlight poles along the evening jogging track are completely dark after 7 PM.",
      location: "Riverside Park Walkway, Gate 2",
      ward: "Ward 5",
      priority: "High",
      status: "Assigned",
      reportedBy: rohan._id,
      assignedDepartment: deptByCode.ELC._id,
      supporters: [rohan._id],
      upvotes: 1,
      statusHistory: [
        { status: "Pending", note: "Report filed by citizen.", changedBy: rohan._id },
        { status: "Assigned", note: "Assigned to Electrical & Streetlights.", changedBy: admin._id }
      ]
    },
    {
      trackingId: "CP-2026-1004",
      title: "Main water pipeline leakage near Greenwood Park",
      category: "Water",
      description:
        "Clean drinking water has been leaking from a joint near the park entrance for several hours every morning.",
      location: "Greenwood Park Main Gate",
      ward: "Ward 8",
      priority: "Critical",
      status: "Resolved",
      reportedBy: neha._id,
      assignedDepartment: deptByCode.WTR._id,
      assignedTo: waterOfficer._id,
      supporters: [neha._id, aarav._id, rohan._id],
      upvotes: 3,
      resolutionNote: "Damaged rubber gasket replaced and pressure-tested successfully.",
      resolvedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      statusHistory: [
        { status: "Pending", note: "Report filed by citizen.", changedBy: neha._id },
        { status: "Assigned", note: "Assigned to Water Supply.", changedBy: admin._id },
        { status: "In Progress", note: "Valve isolated and repair started.", changedBy: waterOfficer._id },
        { status: "Resolved", note: "Damaged rubber gasket replaced and pressure-tested successfully.", changedBy: waterOfficer._id }
      ]
    },
    {
      trackingId: "CP-2026-1005",
      title: "Blocked storm drain on Elm Street corner",
      category: "Drainage",
      description:
        "Plastic waste and silt have blocked the corner grate causing waterlogging whenever it rains.",
      location: "Elm Street & 4th Avenue",
      ward: "Ward 12",
      priority: "Medium",
      status: "Under Review",
      reportedBy: aarav._id,
      assignedDepartment: deptByCode.DRN._id,
      supporters: [aarav._id, rohan._id],
      upvotes: 2,
      statusHistory: [
        { status: "Pending", note: "Report filed by citizen.", changedBy: aarav._id },
        { status: "Under Review", note: "Inspection scheduled by municipal desk.", changedBy: admin._id }
      ]
    }
  ];

  const issueByTracking = {};
  for (const def of issueDefs) {
    const issue = await Issue.findOneAndUpdate(
      { trackingId: def.trackingId },
      { $setOnInsert: def },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
    issueByTracking[def.trackingId] = issue;
  }

  // 4. Seed 2 Community Polls (idempotent via question)
  const pollDefs = [
    {
      question: "Should College Road convert the unused plot into a community reading garden?",
      description: "The municipal plot adjacent to the library can be landscaped with shaded benches and native plants.",
      category: "Parks & Public Spaces",
      options: [
        { text: "Yes, build the community garden", votes: [aarav._id, neha._id] },
        { text: "No, keep it as open parking", votes: [rohan._id] }
      ],
      createdBy: admin._id,
      status: "active"
    },
    {
      question: "Which infrastructure upgrade should be prioritized in next quarter's ward budget?",
      description: "Help prioritize municipal funds for Q2 public works.",
      category: "Budget & Planning",
      options: [
        { text: "LED streetlights on internal lanes", votes: [rohan._id] },
        { text: "Stormwater drainage desilting", votes: [aarav._id] },
        { text: "Road resurfacing and speed breakers", votes: [] }
      ],
      createdBy: admin._id,
      status: "active"
    }
  ];

  const seededPolls = [];
  for (const def of pollDefs) {
    const poll = await Poll.findOneAndUpdate(
      { question: def.question },
      { $setOnInsert: def },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
    seededPolls.push(poll);
  }

  // 5. Seed Sample Notifications (idempotent via user + title + message)
  const notificationDefs = [
    {
      user: aarav._id,
      issue: issueByTracking["CP-2026-1001"]._id,
      type: "STATUS_UPDATED",
      title: "Status Update: CP-2026-1001",
      message: "Roads & Infrastructure moved your pothole report to In Progress.",
      read: false
    },
    {
      user: neha._id,
      issue: issueByTracking["CP-2026-1004"]._id,
      type: "ISSUE_RESOLVED",
      title: "Issue Resolved: CP-2026-1004",
      message: "Your water leakage report has been resolved. Gasket replaced and pressure-tested.",
      read: false
    },
    {
      user: rohan._id,
      issue: issueByTracking["CP-2026-1003"]._id,
      type: "ISSUE_ASSIGNED",
      title: "Issue Assigned: CP-2026-1003",
      message: "Your streetlight report has been assigned to Electrical & Streetlights.",
      read: true
    },
    {
      user: admin._id,
      issue: issueByTracking["CP-2026-1002"]._id,
      type: "ISSUE_CREATED",
      title: "New Issue: CP-2026-1002",
      message: "Neha Deshmukh reported an overflowing garbage bin in Sector 4 Market Lane.",
      read: false
    },
    {
      user: roadsOfficer._id,
      issue: issueByTracking["CP-2026-1001"]._id,
      type: "ISSUE_ASSIGNED",
      title: "Assigned to You: CP-2026-1001",
      message: "Please complete patch work on College Road bus stop pothole.",
      read: false
    },
    {
      user: aarav._id,
      poll: seededPolls[0]._id,
      type: "POLL_CREATED",
      title: "New Community Poll",
      message: "Vote now: Should College Road convert the unused plot into a community reading garden?",
      read: false
    }
  ];

  for (const def of notificationDefs) {
    await Notification.findOneAndUpdate(
      { user: def.user, title: def.title, message: def.message },
      { $setOnInsert: def },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
  }

  console.log("Seed completed successfully!");
  console.log(`- Departments: ${await Department.countDocuments()}`);
  console.log(`- Users:       ${await User.countDocuments()}`);
  console.log(`- Issues:      ${await Issue.countDocuments()}`);
  console.log(`- Polls:       ${await Poll.countDocuments()}`);
  console.log(`- Notifs:      ${await Notification.countDocuments()}`);
  console.log("");
  console.log("Test Credentials (all use password: Password@123):");
  console.log("  Admin:      admin@civicpulse.gov");
  console.log("  Citizen 1:  aarav@example.com");
  console.log("  Citizen 2:  neha@example.com");
  console.log("  Citizen 3:  rohan@example.com");
  console.log("  Department: roads.dept@civicpulse.gov (Roads & Infrastructure)");
  console.log("  Department: water.dept@civicpulse.gov (Water Supply)");
}

async function runCliSeed() {
  await connectDB();
  await seedData();
}

if (require.main === module) {
  runCliSeed()
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await disconnectDB();
    });
}

module.exports = { seedData };
