
import "dotenv/config";

import app from "./src/express-app.js";
import { connectDB } from "./src/config/db.js";

// Wait until MongoDB is connected before accepting requests
console.log("Starting MongoDB connection...");
await connectDB();
console.log("MongoDB connection completed.");

// Start a local server only during local development
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 8000;

  app.listen(PORT, () => {
    console.log(`Kindora server running on port ${PORT}`);
  });
}

// Export the Express app for Vercel
export default app;
