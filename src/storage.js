const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data.json');

function load() {
  if (!fs.existsSync(FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(FILE, 'utf-8'));
  } catch {
    return [];
  }
}

function save(data) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function addRegistration(data) {
  const all = load();
  const entry = {
    id: all.length + 1,
    full_name: data.full_name,
    phone: data.phone,
    attend_forum: data.attend_forum,
    attend_dinner: data.attend_forum ? data.attend_dinner : false,
    created_at: new Date().toISOString(),
  };
  all.push(entry);
  save(all);
  return entry;
}

function getAll() {
  return load();
}

module.exports = { addRegistration, getAll };
