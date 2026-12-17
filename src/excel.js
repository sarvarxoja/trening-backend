const ExcelJS = require('exceljs');
const { formatDate, formatDays, formatPhone, formatTraining } = require('./format');

async function buildExcelBuffer(data) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Ro\'yxat', { views: [{ state: 'frozen', ySplit: 1 }] });

  sheet.columns = [
    { header: '№', key: 'id', width: 6 },
    { header: 'F.I.Sh.', key: 'full_name', width: 34 },
    { header: 'Telefon raqami', key: 'phone', width: 20 },
    { header: 'O\'qish formati', key: 'format', width: 18 },
    { header: 'Kunlar', key: 'days', width: 20 },
    { header: 'Ishtirokchilar soni', key: 'participants', width: 20 },
    { header: 'Bir kishi uchun (so\'m)', key: 'price_per_person', width: 24, style: { numFmt: '#,##0' } },
    { header: 'Jami (so\'m)', key: 'total_price', width: 18, style: { numFmt: '#,##0' } },
    { header: 'Sana', key: 'created_at', width: 20 },
  ];

  sheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0E2A47' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  data.forEach((entry) => {
    sheet.addRow({
      ...entry,
      phone: formatPhone(entry.phone),
      format: formatTraining(entry.format),
      days: formatDays(entry.days),
      created_at: formatDate(entry.created_at),
    });
  });

  return workbook.xlsx.writeBuffer();
}

module.exports = { buildExcelBuffer };
