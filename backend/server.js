const app = require("./src/app");
const env = require("./src/config/env");
const { connectDB } = require("./src/config/db");
const { seedData } = require("./src/seed/seed");
const User = require("./src/models/User");

async function startServer() {
  try {
    const dbInfo = await connectDB();

    // Only auto-seed when explicitly running on the ephemeral demo fallback DB
    if (dbInfo.mode === "memory-fallback") {
      const userCount = await User.countDocuments();
      if (userCount === 0) {
        await seedData();
      }
    }

    app.listen(env.PORT, () => {
      console.log(`Civic Pulse API listening on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
}

startServer();
