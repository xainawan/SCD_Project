// app.js
import express from "express";
import fetch from "node-fetch";
import { connectDB, Record } from "./db.js";
import dotenv from "dotenv";

dotenv.config();

// Connect to MongoDB
await connectDB();

// Initialize Express
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// ---------------- API Endpoints ----------------

// Fetch a todo from placeholder and save in MongoDB
app.get("/todo/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const response = await fetch(`https://jsonplaceholder.typicode.com/todos/${id}`);
    const json = await response.json();

    // Save in MongoDB
    await Record.create({
      id: json.id.toString(),
      name: json.title,
      created: new Date()
    });

    res.json(json);
  } catch (err) {
    console.error("Fetch error:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Get all records
app.get("/records", async (req, res) => {
  try {
    const records = await Record.find();
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Search records by keyword (case-insensitive)
app.get("/search/:keyword", async (req, res) => {
  const { keyword } = req.params;
  try {
    const results = await Record.find({ name: { $regex: keyword, $options: "i" } });
    res.json({ count: results.length, results });
  } catch (err) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Sort records by field and direction
app.get("/sort/:field/:direction", async (req, res) => {
  const { field, direction } = req.params;
  const sortField = field === "name" ? "name" : "created";
  const sortOrder = direction === "asc" ? 1 : -1;
  try {
    const sorted = await Record.find().sort({ [sortField]: sortOrder });
    res.json(sorted);
  } catch (err) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Export all records to export.txt
app.get("/export", async (req, res) => {
  try {
    const records = await Record.find();
    let output = `Export Date: ${new Date().toISOString()}\nTotal Records: ${records.length}\nFile: export.txt\n\n`;
    records.forEach((r, i) => {
      const createdStr = r.created ? r.created.toISOString().split('T')[0] : "N/A";
      const nameStr = r.name || "N/A";
      output += `${i+1}. ID: ${r.id} | Name: ${nameStr} | Created: ${createdStr}\n`;
    });
    fs.writeFileSync("export.txt", output);
    res.json({ message: "Data exported successfully to export.txt" });
  } catch (err) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Vault statistics
app.get("/stats", async (req, res) => {
  try {
    const records = await Record.find();
    if (!records.length) return res.json({ message: "No Records Found" });

    const total = records.length;
    const lastModified = new Date(Math.max(...records.map(r => r.created ? r.created.getTime() : 0)));
    const recordsWithName = records.filter(r => r.name);
    const longest = recordsWithName.length ? recordsWithName.reduce((a,b) => (a.name.length > b.name.length ? a : b)).name : "N/A";

    const createdDates = records.map(r => r.created ? r.created.getTime() : null).filter(d => d);
    const earliest = createdDates.length ? new Date(Math.min(...createdDates)) : "N/A";
    const latest = createdDates.length ? new Date(Math.max(...createdDates)) : "N/A";

    res.json({
      totalRecords: total,
      lastModified: lastModified instanceof Date ? lastModified.toISOString().split('T')[0] : "N/A",
      longestName: longest,
      earliestRecord: earliest instanceof Date ? earliest.toISOString().split('T')[0] : "N/A",
      latestRecord: latest instanceof Date ? latest.toISOString().split('T')[0] : "N/A"
    });
  } catch (err) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

