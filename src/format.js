const formatSum = (value) => `${String(value).replace(/\B(?=(\d{3})+$)/g, ' ')} so'm`;

const formatDays = (days) => (days === 5 ? '5 kun (to\'liq kurs)' : `${days} kun`);

// +998901234567 -> +998 90 123 45 67
const formatPhone = (phone) => phone.replace(/^(\+998)(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4 $5');

const formatDate = (iso) =>
  new Date(iso).toLocaleString('ru-RU', {
    timeZone: 'Asia/Tashkent',
    dateStyle: 'short',
    timeStyle: 'short',
  });

module.exports = { formatSum, formatDays, formatPhone, formatDate };
