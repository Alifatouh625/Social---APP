
import mongoose from "mongoose";

const connectDB = async (): Promise<void> => {
  try {
    const DB_URI = process.env.DB_URI;

    if (!DB_URI) {
      throw new Error("DB_URI is missing");
    }

    await mongoose.connect(DB_URI, {
      dbName: process.env.DB_NAME,
    });

    console.log("MongoDB Connected Successfully ✅");
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error("MongoDB Connection Failed ❌", error.message);
    }

    throw error;
  }
};

export default connectDB;
