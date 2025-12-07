// db.js
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

// Connect to MongoDB
export async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected ✓");
  } catch (err) {
    console.error("MongoDB Error:", err);
  }
}

// Record schema and model
const recordSchema = new mongoose.Schema({
  id: String,
  name: String,
  created: Date
});

export const Record = mongoose.model("Record", recordSchema);

