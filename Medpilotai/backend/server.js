const app = require("./app");
const prisma = require("./utils/prisma");
const { ensureSystemAdmin } = require("./database/ensureSystemAdmin");
require("dotenv").config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Test database connection
    await prisma.$connect();
    console.log("✅ Database connected successfully");

    // Ensure system admin exists (from .env credentials)
    await ensureSystemAdmin();

    // Start server
    app.listen(PORT, () => {
      console.log(`✅ Server running on port ${PORT}`);
      console.log(`✅ Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error("❌ Server failed to start:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

startServer();
