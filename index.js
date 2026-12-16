require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const routes = require('./src/routes');
const { initBot } = require('./src/telegram');

const app = express();
const PORT = process.env.PORT || 3000;

// Nginx/hosting orqasida ishlaganda limiter foydalanuvchining haqiqiy IP manzilini ko'rishi uchun
app.set('trust proxy', 'loopback, linklocal, uniquelocal');

// Security headers (crossOriginResourcePolicy o'chirildi — API cross-origin ishlashi uchun)
app.use(helmet({ crossOriginResourcePolicy: false }));

// CORS
app.use(cors({ origin: '*' }));

// JSON parser
app.use(express.json());

// Rate limiter: 15 daqiqada max 10 request (har bir IP uchun)
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Juda ko\'p so\'rov yuborildi. Iltimos, biroz kuting.',
  },
});

app.use('/api/register', limiter);

// Routes
app.use('/api', routes);

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Event registration API ishlayapti' });
});

app.listen(PORT, () => {
  console.log(`Server http://localhost:${PORT} da ishlamoqda`);
  initBot();
});
