const express = require('express');
const { addRegistration } = require('./storage');
const { sendRegistrationNotification } = require('./telegram');
const { generateExcel } = require('./excel');

const router = express.Router();

// POST /api/register
router.post('/register', async (req, res) => {
  const { full_name, phone, attend_forum, attend_dinner } = req.body;

  if (!full_name || typeof full_name !== 'string' || full_name.trim() === '') {
    return res.status(400).json({ success: false, message: 'full_name majburiy maydon' });
  }
  if (!phone || typeof phone !== 'string' || phone.trim() === '') {
    return res.status(400).json({ success: false, message: 'phone majburiy maydon' });
  }
  if (typeof attend_forum !== 'boolean') {
    return res.status(400).json({ success: false, message: 'attend_forum boolean bo\'lishi kerak' });
  }

  const entry = addRegistration({ full_name: full_name.trim(), phone: phone.trim(), attend_forum, attend_dinner });

  try {
    await sendRegistrationNotification(entry);
  } catch (err) {
    console.error('Telegram xato:', err.message);
  }

  return res.status(201).json({ success: true, message: 'Muvaffaqiyatli ro\'yxatdan o\'tdingiz', data: entry });
});

// GET /api/export
router.get('/export', async (req, res) => {
  try {
    await generateExcel(res);
  } catch (err) {
    console.error('Excel xato:', err.message);
    res.status(500).json({ success: false, message: 'Excel yaratishda xato' });
  }
});

module.exports = router;
