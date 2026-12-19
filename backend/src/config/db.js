const mongoose = require("mongoose");
const env = require("./env");

let memoryServerInstance = null;

async function connectDB() {
  try {
    await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000
    });
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
    return { mode: "mongodb", uri: env.MONGO_URI };
  } catch (err) {
    if (!env.ALLOW_MEMORY_DB_FALLBACK) {
      console.error(`MongoDB connection failed (${env.MONGO_URI}): ${err.message}`);
      throw err;
    }

    // Optional demo fallback only when explicitly enabled
    console.warn(
      `Local MongoDB unreachable (${err.message}). Starting optional mongodb-memory-server demo fallback...`
    );
    const { MongoMemoryServer } = require("mongodb-memory-server");
    memoryServerInstance = await MongoMemoryServer.create({
      instance: { dbName: "civicpulse" }
    });
    const memoryUri = memoryServerInstance.getUri();
    await mongoose.connect(memoryUri, { dbName: "civicpulse" });
    console.warn(`Connected to DEMO in-memory MongoDB at ${memoryUri}`);
    return { mode: "memory-fallback", uri: memoryUri };
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}

module.exports = { connectDB, disconnectDB };
