import { MongoClient } from "mongodb";

export const client = new MongoClient(process.env.MONGODB_URI);

let db;

export const connectDB = async () => {
  try {
    await client.connect();

    db = client.db(process.env.DB_NAME);

    // Prevent duplicate registrations for the same event and user
    await db
      .collection("eventJoins")
      .createIndex({ eventId: 1, userEmail: 1 }, { unique: true });

    console.log("MongoDB connected successfully!");
    console.log("Event registration unique index is ready!");

    return db;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

export const getDB = () => {
  if (!db) {
    throw new Error("Database is not connected yet.");
  }

  return db;
};
