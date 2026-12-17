const express = require('express');
const { addRegistration } = require('./storage');
const { sendRegistrationNotification } = require('./telegram');
const { isValidFormat } = require('./format');
const { getPrice, isValidDays } = require('./prices');

const router = express.Router();

const MAX_PARTICIPANTS = 100;

// POST /api/register
// body: { full_name, phone: "+998901234567", 
//         format: "offline" | "online", days: 1-5, participants: 1-100 }
router.post('/register', (req, res) => {
  const { full_name, phone, format, days, participants } = req.body ?? {};
  const fail = (message) => res.status(400).json({ success: false, message });

  const name = typeof full_name === 'string' ? full_name.trim().replace(/\s+/g, ' ') : '';
  if (!name || name.length > 120) return fail('full_name majburiy maydon (120 belgigacha)');
  if (typeof phone !== 'string' || !/^\+998\d{9}$/.test(phone)) {
    return fail('phone +998XXXXXXXXX ko\'rinishida bo\'lishi kerak');
  }
  // Yangilanish paytida ochiq qolgan eski sahifalar format yubormaydi: ularning arizasi yo'qolmasin
  if (format !== undefined && !isValidFormat(format)) return fail('format "offline" yoki "online" bo\'lishi kerak');
  if (!isValidDays(days)) return fail('days 1 dan 5 gacha butun son bo\'lishi kerak');
  if (!Number.isInteger(participants) || participants < 1 || participants > MAX_PARTICIPANTS) {
    return fail(`participants 1 dan ${MAX_PARTICIPANTS} gacha butun son bo'lishi kerak`);
  }

  const price = getPrice(days);
  let entry;
  try {
    entry = addRegistration({
      full_name: name,
      phone,
      format: format ?? null,
      days,
      participants,
      price_per_person: price,
      total_price: price * participants,
    });
  } catch (err) {
    console.error('Arizani saqlashda xato:', err.message);
    return res.status(500).json({ success: false, message: 'Arizani saqlab bo\'lmadi' });
  }

  // Ariza saqlandi: foydalanuvchi Telegram javobini kutib turmaydi
  sendRegistrationNotification(entry);

  return res.status(201).json({ success: true, message: 'Ariza qabul qilindi', data: entry });
});

module.exports = router;
