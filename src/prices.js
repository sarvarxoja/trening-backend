// DIQQAT: narxlar frontend/src/data/prices.js dagi bilan bir xil bo'lishi kerak.
// Yakuniy summa shu yerda hisoblanadi, brauzerdan kelgan summaga ishonilmaydi.
const PRICES = {
  1: { early: 800_000, regular: 850_000 },
  2: { early: 1_550_000, regular: 1_650_000 },
  3: { early: 2_250_000, regular: 2_400_000 },
  4: { early: 2_900_000, regular: 3_150_000 },
  5: { early: 3_500_000, regular: 3_800_000 },
};

// Erta bron 28-dekabr kuni oxirigacha (Toshkent vaqti) amal qiladi
const EARLY_DEADLINE = new Date('2026-12-29T00:00:00+05:00');

const isValidDays = (days) => Number.isInteger(days) && Object.hasOwn(PRICES, days);

function getPrice(days, now = new Date()) {
  return now < EARLY_DEADLINE ? PRICES[days].early : PRICES[days].regular;
}

module.exports = { getPrice, isValidDays };
