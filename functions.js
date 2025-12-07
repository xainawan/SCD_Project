const fs = require("fs");
const { Record } = require("./db");

// Create backup folder if missing
if (!fs.existsSync("backups")) fs.mkdirSync("backups");

// Backup generator
async function createBackup() {
  const data = await Record.find();
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `backups/backup_${timestamp}.json`;
  fs.writeFileSync(filename, JSON.stringify(data, null, 2));
  console.log("Backup created:", filename);
}

// Search
async function searchRecords(keyword) {
  const results = await Record.find({
    name: { $regex: keyword, $options: "i" }
  });

  if (results.length === 0) {
    console.log("No records found.");
    return;
  }

  console.log(`Found ${results.length} record(s):`);
  results.forEach(r =>
    console.log(`ID: ${r.id} | Name: ${r.name} | Created: ${r.created}`)
  );
}

// Sorting
async function sortRecords(field, direction) {
  let sortBy = field === "name" ? "name" : "created";
  let order = direction === "asc" ? 1 : -1;

  const sorted = await Record.find().sort({ [sortBy]: order });

  console.log("Sorted Records:");
  sorted.forEach(r =>
    console.log(`ID: ${r.id} | Name: ${r.name} | Created: ${r.created}`)
  );
}

// Export to file
async function exportData() {
  const records = await Record.find();
  let output = `Export Date: ${new Date()}\nTotal Records: ${records.length}\n\n`;

  records.forEach(r => {
    output += `ID: ${r.id} | Name: ${r.name} | Created: ${r.created}\n`;
  });

  fs.writeFileSync("export.txt", output);
  console.log("Data exported successfully to export.txt");
}

// Statistics
async function viewStats() {
  const records = await Record.find();
  console.log("Vault Statistics:");
  console.log("------------------");
  console.log("Total Records:", records.length);

  if (records.length === 0) return;

  const longestName = records.reduce((a, b) =>
    a.name.length > b.name.length ? a : b
  );

  const earliest = records.reduce((a, b) =>
    a.created < b.created ? a : b
  );

  const latest = records.reduce((a, b) =>
    a.created > b.created ? a : b
  );

  console.log(`Longest Name: ${longestName.name} (${longestName.name.length} chars)`);
  console.log(`Earliest Record: ${earliest.created}`);
  console.log(`Latest Record: ${latest.created}`);
}

module.exports = {
  createBackup,
  searchRecords,
  sortRecords,
  exportData,
  viewStats
};
