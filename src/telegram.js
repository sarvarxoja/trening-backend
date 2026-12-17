const TelegramBot = require('node-telegram-bot-api');
const { getAll } = require('./storage');
const { buildExcelBuffer } = require('./excel');
const { formatDate, formatDays, formatPhone, formatSum, formatTraining } = require('./format');

const RETRY_DELAYS_MS = [0, 3_000, 15_000, 60_000];

let bot = null;
let migratedChatId = null;

// Bot faqat .env dagi TELEGRAM_CHAT_ID guruhiga yozadi
function getChatId() {
  if (migratedChatId) return migratedChatId;
  const id = (process.env.TELEGRAM_CHAT_ID || '').trim();
  return /^-\d+$/.test(id) ? id : null;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const escapeHtml = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// .env.example dagi namuna ID lar haqiqiy admin hisoblanmaydi
const SAMPLE_ADMIN_IDS = [111111111, 222222222, 333333333];

function getAdminIds() {
  return (process.env.TELEGRAM_ADMIN_IDS || '')
    .split(',')
    .map((id) => Number(id.trim()))
    .filter((id) => id && !SAMPLE_ADMIN_IDS.includes(id));
}

// TELEGRAM_ADMIN_IDS bo'sh bo'lsa, hech kim admin emas
const isAdmin = (userId) => getAdminIds().includes(userId);

// Buyruqni faqat admin, faqat .env dagi guruhda yoki botning shaxsiy chatida bera oladi.
// Javob har doim guruhga boradi. Qolgan hollarda bot jim turadi.
function onAdminCommand(name, handler) {
  bot.onText(new RegExp(`^/${name}(@\\w+)?(\\s|$)`), async (msg) => {
    const groupId = getChatId();
    const allowedChat = msg.chat.type === 'private' || String(msg.chat.id) === String(groupId);
    if (!groupId || !allowedChat || !isAdmin(msg.from?.id)) {
      console.log(`[Telegram] /${name} rad etildi (user_id: ${msg.from?.id}, chat_id: ${msg.chat.id})`);
      return;
    }
    try {
      await handler(groupId);
    } catch (err) {
      console.error(`/${name} xato:`, err.message);
    }
  });
}

function buildSummary(all) {
  const people = all.reduce((sum, entry) => sum + entry.participants, 0);
  const total = all.reduce((sum, entry) => sum + entry.total_price, 0);
  return [
    `📋 Arizalar: <b>${all.length} ta</b>`,
    `👥 Ishtirokchilar: <b>${people} kishi</b>`,
    `💰 Jami summa: <b>${formatSum(total)}</b>`,
  ].join('\n');
}

function registerHandlers() {
  onAdminCommand('count', (groupId) =>
    bot.sendMessage(groupId, `📊 <b>TRENING: HISOBOT</b>\n\n${buildSummary(getAll())}`, { parse_mode: 'HTML' }),
  );

  onAdminCommand('export', async (groupId) => {
    const data = getAll();
    if (data.length === 0) {
      await bot.sendMessage(groupId, 'ℹ️ Hozircha ariza yo\'q.');
      return;
    }
    const buffer = await buildExcelBuffer(data);
    await bot.sendDocument(
      groupId,
      buffer,
      { caption: `📊 <b>TRENING: ARIZALAR RO'YXATI</b>\n\n${buildSummary(data)}`, parse_mode: 'HTML' },
      {
        filename: `trening_arizalar_${new Date().toISOString().slice(0, 10)}.xlsx`,
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    );
  });

  bot.on('polling_error', (err) => {
    console.error('Telegram polling xato:', err.message);
  });
}

async function initBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.warn('TELEGRAM_BOT_TOKEN yo\'q — bot ishlamaydi');
    return;
  }
  bot = new TelegramBot(token, { polling: false });
  registerHandlers();
  try {
    await bot.deleteWebHook();
  } catch (err) {
    console.error('deleteWebhook xato:', err.message);
  }
  bot.startPolling();
  console.log('Telegram bot ishga tushdi (polling)');
  await checkSettings();
}

// Ishga tushganda .env sozlamalari to'g'riligini terminalda ko'rsatadi
async function checkSettings() {
  if (!getChatId()) {
    console.warn('❌ .env da TELEGRAM_CHAT_ID noto\'g\'ri: guruh ID si minus bilan boshlanadi');
  } else {
    try {
      const chat = await bot.getChat(getChatId());
      console.log(`✅ Arizalar yuboriladigan guruh: ${chat.title ?? chat.id}`);
    } catch (err) {
      console.error('❌ TELEGRAM_CHAT_ID bo\'yicha guruh topilmadi:', err.message);
    }
  }

  const admins = getAdminIds();
  if (admins.length === 0) {
    console.warn('❌ TELEGRAM_ADMIN_IDS sozlanmagan: /export va /count hech kimga ishlamaydi');
  } else {
    console.log(`✅ Adminlar: ${admins.join(', ')}`);
  }
}

function buildMessage(entry) {
  return [
    `🔔 <b>YANGI ARIZA №${entry.id}</b>`,
    '<i>Trening · 11–15 yanvar 2027</i>',
    '',
    `👤 <b>${escapeHtml(entry.full_name)}</b>`,
    `📞 ${formatPhone(entry.phone)}`,
    '',
    `🎓 O'qish formati: <b>${formatTraining(entry.format)}</b>`,
    `📅 Bron: <b>${formatDays(entry.days)}</b>`,
    `👥 Ishtirokchilar: <b>${entry.participants} kishi</b>`,
    `💵 Narxi: ${formatSum(entry.price_per_person)} × ${entry.participants}`,
    '',
    `💰 <b>JAMI: ${formatSum(entry.total_price)}</b>`,
    '',
    `🕐 ${formatDate(entry.created_at)}`,
  ].join('\n');
}

// Guruhga xabar yuboradi, aloqa uzilsa bir necha marta qayta urinadi. Xato tashlamaydi:
// ariza baribir registrations.json da saqlangan va /export da chiqadi.
async function sendRegistrationNotification(entry) {
  if (!bot || !getChatId()) {
    console.warn(`[Telegram] ariza №${entry.id} yuborilmadi: .env da token yoki TELEGRAM_CHAT_ID yo'q`);
    return;
  }

  const text = buildMessage(entry);
  for (const delay of RETRY_DELAYS_MS) {
    await wait(delay);
    try {
      await bot.sendMessage(getChatId(), text, { parse_mode: 'HTML' });
      console.log(`[Telegram] ariza №${entry.id} guruhga yuborildi`);
      return;
    } catch (err) {
      console.error(`[Telegram] ariza №${entry.id} yuborilmadi:`, err.message);
      // Oddiy guruh superguruhga aylansa, uning ID si o'zgaradi
      const newId = err.response?.body?.parameters?.migrate_to_chat_id;
      if (newId) {
        migratedChatId = newId;
        console.warn(`[Telegram] Guruh ID si o'zgardi. .env da TELEGRAM_CHAT_ID=${newId} qilib qo'ying`);
      }
    }
  }
}

module.exports = { initBot, sendRegistrationNotification };
