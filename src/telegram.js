const https = require('https');
const TelegramBot = require('node-telegram-bot-api');
const ExcelJS = require('exceljs');
const { getAll } = require('./storage');

let bot = null;

function isAdmin(userId) {
  const ids = (process.env.TELEGRAM_ADMIN_IDS || '')
    .split(',')
    .map((id) => parseInt(id.trim()))
    .filter(Boolean);
  return ids.length === 0 || ids.includes(userId);
}

function registerHandlers() {
  bot.on('message', (msg) => {
    console.log(`[TG] chat_id: ${msg.chat.id} | user_id: ${msg.from.id} | text: ${msg.text}`);
  });

  bot.onText(/\/start/, (msg) => {
    const name = [msg.from.first_name, msg.from.last_name].filter(Boolean).join(' ');
    console.log(`/start bosdi — User ID: ${msg.from.id} | Chat ID: ${msg.chat.id} | Ism: ${name}`);
  });

  bot.onText(/\/export/, async (msg) => {
    const chatId = msg.chat.id;
    if (!isAdmin(msg.from.id)) {
      return bot.sendMessage(chatId, '⛔ Siz admin emassiz.');
    }
    const data = getAll();
    if (data.length === 0) {
      return bot.sendMessage(chatId, 'ℹ️ Hozircha hech qanday ro\'yxatdan o\'tish yo\'q.');
    }
    try {
      const buffer = await buildExcelBuffer(data);
      await bot.sendDocument(chatId, buffer, {}, {
        filename: `registrations_${Date.now()}.xlsx`,
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    } catch (err) {
      console.error('Excel yuborishda xato:', err.message);
      bot.sendMessage(chatId, '❌ Excel yaratishda xato yuz berdi.');
    }
  });

  bot.onText(/\/count/, (msg) => {
    if (!isAdmin(msg.from.id)) {
      return bot.sendMessage(msg.chat.id, '⛔ Siz admin emassiz.');
    }
    const count = getAll().length;
    bot.sendMessage(msg.chat.id, `📊 Jami ro'yxatdan o'tganlar: *${count} ta*`, { parse_mode: 'Markdown' });
  });

  bot.on('polling_error', (err) => {
    console.error('Telegram polling xato:', err.message);
  });

  console.log('Telegram bot ishga tushdi (polling)');
}

function initBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.warn('TELEGRAM_BOT_TOKEN yo\'q — bot ishlamaydi');
    return;
  }

  // Webhook ni o'chirib, polling boshlash
  https.get(`https://api.telegram.org/bot${token}/deleteWebhook`, (res) => {
    let body = '';
    res.on('data', (chunk) => { body += chunk; });
    res.on('end', () => {
      console.log('Webhook o\'chirildi:', body);
      bot = new TelegramBot(token, { polling: true });
      registerHandlers();
    });
  }).on('error', (err) => {
    console.error('deleteWebhook xato:', err.message);
    // Xato bo'lsa ham polling ni boshlayverish
    bot = new TelegramBot(token, { polling: true });
    registerHandlers();
  });
}

async function buildExcelBuffer(data) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Ro\'yxat');

  sheet.columns = [
    { header: '№', key: 'id', width: 6 },
    { header: 'Ism familiya sharif', key: 'full_name', width: 30 },
    { header: 'Telefon raqami', key: 'phone', width: 18 },
    { header: 'Forumga qatnashish', key: 'attend_forum', width: 22 },
    { header: 'Kechki ovqatga qatnashish', key: 'attend_dinner', width: 28 },
    { header: 'Sana', key: 'created_at', width: 22 },
  ];

  sheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F3864' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  data.forEach((entry) => {
    sheet.addRow({
      id: entry.id,
      full_name: entry.full_name,
      phone: entry.phone,
      attend_forum: entry.attend_forum ? 'Ha' : "Yo'q",
      attend_dinner: entry.attend_forum
        ? entry.attend_dinner ? 'Ha' : "Yo'q"
        : '—',
      created_at: new Date(entry.created_at).toLocaleString('uz-UZ'),
    });
  });

  return workbook.xlsx.writeBuffer();
}

async function sendRegistrationNotification(entry) {
  console.log('[Telegram] sendRegistrationNotification chaqirildi');
  if (!bot) {
    console.warn('[Telegram] bot hali null — xabar yuborilmadi');
    return;
  }
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!chatId) {
    console.warn('[Telegram] TELEGRAM_CHAT_ID yo\'q');
    return;
  }
  console.log(`[Telegram] ${chatId} ga yuborilmoqda...`);

  const forumText = entry.attend_forum ? '✅ Ha' : '❌ Yo\'q';
  const dinnerText = entry.attend_forum
    ? entry.attend_dinner ? '✅ Ha' : '❌ Yo\'q'
    : '—';

  const message =
    `📋 *Yangi ro'yxatdan o'tish* (#${entry.id})\n\n` +
    `👤 *Ism:* ${entry.full_name}\n` +
    `📞 *Telefon:* ${entry.phone}\n` +
    `🏛 *Forumga qatnashish:* ${forumText}\n` +
    `🍽 *Kechki ovqatga qatnashish:* ${dinnerText}\n` +
    `🕐 *Vaqt:* ${new Date(entry.created_at).toLocaleString('uz-UZ')}`;

  await bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
  console.log('[Telegram] xabar muvaffaqiyatli yuborildi');
}

module.exports = { initBot, sendRegistrationNotification };
