
import express from "express";
import { getDB } from "../config/db.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const db = getDB();

    const events = await db
      .collection("events")
      .find({
        eventDate: { $gt: new Date() },
      })
      .sort({ eventDate: 1 })
      .toArray();

    res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Failed to fetch upcoming events:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch upcoming events.",
    });
  }
});

export default router;
