// cli.js
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import promptSync from "prompt-sync";
import { connectDB, Record } from "./db.js";

dotenv.config();
const prompt = promptSync({ sigint: true });

// Ensure backups folder exists
const backupsDir = path.join('.', 'backups');
if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir);

// Connect to MongoDB
await connectDB();
console.log("MongoDB Connected ✓");

// ---------------- Backup Function ----------------
async function backup() {
  const records = await Record.find();
  const filename = `backup_${new Date().toISOString().replace(/[:.]/g,'-')}.json`;
  fs.writeFileSync(path.join(backupsDir, filename), JSON.stringify(records, null, 2));
  console.log(`Backup created: ${filename}`);
}

// ---------------- CLI Menu ----------------
async function menu() {
  while(true) {
    console.log("\nVault Menu:");
    console.log("1. Add Record");
    console.log("2. Delete Record");
    console.log("3. Search Records");
    console.log("4. Sort Records");
    console.log("5. Export Data");
    console.log("6. View Vault Statistics");
    console.log("7. Exit");

    const choice = prompt("Enter choice: ");
    switch(choice) {
      case "1": {
        const id = prompt("Enter ID: ");
        const name = prompt("Enter Name: ");
        const created = new Date();
        await Record.create({ id, name, created });
        console.log("Record added!");
        await backup();
        break;
      }

      case "2": {
        const id = prompt("Enter ID to delete: ");
        const result = await Record.deleteOne({ id });
        console.log(result.deletedCount ? "Record deleted!" : "Record not found!");
        await backup();
        break;
      }

      case "3": {
        const keyword = prompt("Enter search keyword: ");
        const results = await Record.find({ name: { $regex: keyword, $options: "i" } });
        if (!results.length) console.log("No records found.");
        else {
          console.log(`Found ${results.length} matching records:`);
          results.forEach((r,i) => {
            const createdStr = r.created ? r.created.toISOString().split('T')[0] : "N/A";
            const nameStr = r.name || "N/A";
            console.log(`${i+1}. ID: ${r.id} | Name: ${nameStr} | Created: ${createdStr}`);
          });
        }
        break;
      }

      case "4": {
        const field = prompt("Sort by (name/created): ");
        const order = prompt("Order (asc/desc): ");
        const sortObj = {};
        sortObj[field === "name" ? "name" : "created"] = order === "asc" ? 1 : -1;
        const sorted = await Record.find().sort(sortObj);
        console.log("Sorted Records:");
        sorted.forEach((r,i) => {
          const createdStr = r.created ? r.created.toISOString().split('T')[0] : "N/A";
          const nameStr = r.name || "N/A";
          console.log(`${i+1}. ID: ${r.id} | Name: ${nameStr} | Created: ${createdStr}`);
        });
        break;
      }

      case "5": {
        const records = await Record.find();
        let output = `Export Date: ${new Date().toISOString()}\nTotal Records: ${records.length}\nFile: export.txt\n\n`;
        records.forEach((r,i) => {
          const createdStr = r.created ? r.created.toISOString().split('T')[0] : "N/A";
          const nameStr = r.name || "N/A";
          output += `${i+1}. ID: ${r.id} | Name: ${nameStr} | Created: ${createdStr}\n`;
        });
        fs.writeFileSync("export.txt", output);
        console.log("Data exported successfully to export.txt");
        break;
      }

      case "6": {
        const records = await Record.find();
        if (!records.length) { console.log("No records found."); break; }

        const total = records.length;
        const lastModified = new Date(Math.max(...records.map(r => r.created ? r.created.getTime() : 0)));
        const recordsWithName = records.filter(r => r.name);
        const longest = recordsWithName.length ? recordsWithName.reduce((a,b) => (a.name.length > b.name.length ? a : b)).name : "N/A";

        const createdDates = records.map(r => r.created ? r.created.getTime() : null).filter(d => d);
        const earliest = createdDates.length ? new Date(Math.min(...createdDates)) : "N/A";
        const latest = createdDates.length ? new Date(Math.max(...createdDates)) : "N/A";

        console.log("Vault Statistics:\n--------------------------");
        console.log(`Total Records: ${total}`);
        console.log(`Last Modified: ${lastModified instanceof Date ? lastModified.toISOString().split('T')[0] : "N/A"}`);
        console.log(`Longest Name: ${longest}${longest !== "N/A" ? ` (${longest.length} characters)` : ""}`);
        console.log(`Earliest Record: ${earliest instanceof Date ? earliest.toISOString().split('T')[0] : "N/A"}`);
        console.log(`Latest Record: ${latest instanceof Date ? latest.toISOString().split('T')[0] : "N/A"}`);
        break;
      }

      case "7":
        console.log("Exiting...");
        process.exit(0);

      default:
        console.log("Invalid choice!");
    }
  }
}

menu();

