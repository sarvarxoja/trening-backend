const fs = require('fs');
const path = require('path');

// Trening arizalari. Eski tadbir ro'yxati data.json da o'zgarishsiz qoladi.
const FILE = path.join(__dirname, '..', 'registrations.json');

function load() {
  if (!fs.existsSync(FILE)) return [];
  // Fayl buzilgan bo'lsa xato chiqadi: bo'sh ro'yxat bilan ustidan yozib yuborilmaydi
  return JSON.parse(fs.readFileSync(FILE, 'utf-8'));
}

function save(data) {
  const temp = `${FILE}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(temp, FILE);
}

function addRegistration(data) {
  const all = load();
  const entry = {
    id: all.length + 1,
    full_name: data.full_name,
    phone: data.phone,
    format: data.format,
    days: data.days,
    participants: data.participants,
    price_per_person: data.price_per_person,
    total_price: data.total_price,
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
