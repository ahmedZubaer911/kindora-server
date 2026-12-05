import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./auth.js";
import eventRoutes from "./routes/event.routes.js";

import { connectDB } from "./config/db.js";

console.log("Starting MongoDB connection...");
await connectDB();
console.log("MongoDB connection completed.");

const app = express();

// Allow requests from the Next.js frontend
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

// Better Auth handler — must come before express.json()
app.all("/api/auth/*splat", toNodeHandler(auth));

// Parse JSON for our other API routes
app.use(express.json());
app.use("/api/events",eventRoutes);

// Basic routes
app.get("/", (req, res) => {
  res.send("Kindora API is running!");
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Kindora server is healthy!",
  });
});

export default app;