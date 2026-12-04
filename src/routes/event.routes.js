import express from "express";
import { getDB } from "../config/db.js";
import { verifyJWT } from "../middleware/verifyJWT.js";
import { ObjectId } from "mongodb";

const router = express.Router();

// GET: Fetch all upcoming events (Public)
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

// POST: Create a new event (Protected)
router.post("/", verifyJWT, async (req, res) => {
  try {
    const { title, description, eventType, thumbnail, location, eventDate } =
      req.body;

    // Validate required fields
    if (
      !title?.trim() ||
      !description?.trim() ||
      !eventType?.trim() ||
      !thumbnail?.trim() ||
      !location?.trim() ||
      !eventDate
    ) {
      return res.status(400).json({
        success: false,
        message: "All event fields are required.",
      });
    }

    // Validate event date
    const parsedDate = new Date(eventDate);

    if (Number.isNaN(parsedDate.getTime()) || parsedDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Event date must be a valid future date.",
      });
    }

    // Get creator email from the verified JWT
    if (!req.user.email) {
      return res.status(401).json({
        success: false,
        message: "User email not found in authentication token.",
      });
    }

    const newEvent = {
      title: title.trim(),
      description: description.trim(),
      eventType: eventType.trim(),
      thumbnail: thumbnail.trim(),
      location: location.trim(),
      eventDate: parsedDate,
      creatorEmail: req.user.email,
      createdAt: new Date(),
    };

    const db = getDB();

    const result = await db.collection("events").insertOne(newEvent);

    res.status(201).json({
      success: true,
      message: "Event created successfully!",
      eventId: result.insertedId,
    });
  } catch (error) {
    console.error("Failed to create event:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create event.",
    });
  }
});

// GET: Fetch events created by the logged-in user (Protected)
router.get("/mine", verifyJWT, async (req, res) => {
  try {
    const db = getDB();

    const events = await db
      .collection("events")
      .find({ creatorEmail: req.user.email })
      .sort({ eventDate: 1 })
      .toArray();

    res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Failed to fetch user's events:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch your events.",
    });
  }
});

// GET: Fetch events joined by the logged-in user (Protected)
router.get("/joined", verifyJWT, async (req, res) => {
  try {
    const db = getDB();

    const joins = await db
      .collection("eventJoins")
      .find({ userEmail: req.user.email })
      .toArray();

    const eventIds = joins.map((join) => join.eventId);

    const events = await db
      .collection("events")
      .find({ _id: { $in: eventIds } })
      .toArray();

    // Sort joined events by event date
    events.sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));

    res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Failed to fetch joined events:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch joined events.",
    });
  }
});

// GET: Fetch community impact statistics (Public)
router.get("/stats", async (req, res) => {
  try {
    const db = getDB();

    const eventsCollection = db.collection("events");
    const joinsCollection = db.collection("eventJoins");

    const now = new Date();

    const [totalEvents, upcomingEvents, completedEvents, totalParticipants] =
      await Promise.all([
        eventsCollection.countDocuments(),

        eventsCollection.countDocuments({
          eventDate: { $gt: now },
        }),

        eventsCollection.countDocuments({
          eventDate: { $lte: now },
        }),

        joinsCollection.countDocuments(),
      ]);

    res.status(200).json({
      success: true,
      stats: {
        totalEvents,
        totalParticipants,
        upcomingEvents,
        completedEvents,
      },
    });
  } catch (error) {
    console.error("Failed to fetch community statistics:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch community statistics.",
    });
  }
});

// GET: Fetch the latest 6 upcoming events (Public)
router.get("/latest", async (req, res) => {
  try {
    const db = getDB();

    const events = await db
      .collection("events")
      .find({
        eventDate: { $gt: new Date() },
      })
      .sort({ createdAt: -1 })
      .limit(6)
      .toArray();

    res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Failed to fetch latest events:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch latest events.",
    });
  }
});

// GET: Fetch a single event by ID (Public)
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const db = getDB();

    const event = await db.collection("events").findOne({
      _id: new ObjectId(id),
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    res.status(200).json({
      success: true,
      event,
    });
  } catch (error) {
    console.error("Failed to fetch event:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch event.",
    });
  }
});

// POST: Join an event (Protected)
router.post("/:id/join", verifyJWT, async (req, res) => {
  try {
    const { id } = req.params;
    const userEmail = req.user.email;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    if (!userEmail) {
      return res.status(401).json({
        success: false,
        message: "User email not found.",
      });
    }

    const db = getDB();

    const event = await db.collection("events").findOne({
      _id: new ObjectId(id),
      eventDate: { $gt: new Date() },
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Upcoming event not found.",
      });
    }

    const eventJoins = db.collection("eventJoins");

    const existingJoin = await eventJoins.findOne({
      eventId: new ObjectId(id),
      userEmail,
    });

    if (existingJoin) {
      return res.status(409).json({
        success: false,
        message: "You have already joined this event.",
      });
    }

    await eventJoins.insertOne({
      eventId: new ObjectId(id),
      userEmail,
      joinedAt: new Date(),
    });

    res.status(201).json({
      success: true,
      message: "You have successfully joined the event!",
    });
  } catch (error) {
    console.error("Failed to join event:", error);

    res.status(500).json({
      success: false,
      message: "Failed to join event.",
    });
  }
});

// PUT: Update an event (Protected, owner only)
router.put("/:id", verifyJWT, async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const { title, description, eventType, thumbnail, location, eventDate } =
      req.body;

    if (
      !title?.trim() ||
      !description?.trim() ||
      !eventType?.trim() ||
      !thumbnail?.trim() ||
      !location?.trim() ||
      !eventDate
    ) {
      return res.status(400).json({
        success: false,
        message: "All event fields are required.",
      });
    }

    const parsedDate = new Date(eventDate);

    if (Number.isNaN(parsedDate.getTime()) || parsedDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Event date must be a valid future date.",
      });
    }

    const db = getDB();

    const result = await db.collection("events").updateOne(
      {
        _id: new ObjectId(id),
        creatorEmail: req.user.email,
      },
      {
        $set: {
          title: title.trim(),
          description: description.trim(),
          eventType: eventType.trim(),
          thumbnail: thumbnail.trim(),
          location: location.trim(),
          eventDate: parsedDate,
          updatedAt: new Date(),
        },
      },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Event not found or you are not its owner.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Event updated successfully!",
    });
  } catch (error) {
    console.error("Failed to update event:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update event.",
    });
  }
});

// DELETE: Delete an event (Protected, owner only)
router.delete("/:id", verifyJWT, async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const db = getDB();

    const result = await db.collection("events").deleteOne({
      _id: new ObjectId(id),
      creatorEmail: req.user.email,
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Event not found or you are not its owner.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Event deleted successfully!",
    });
  } catch (error) {
    console.error("Failed to delete event:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete event.",
    });
  }
});

export default router;
