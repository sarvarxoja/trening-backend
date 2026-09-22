const ExcelJS = require('exceljs');
const { getAll } = require('./storage');

async function generateExcel(res) {
  const data = getAll();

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

  // Style header row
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

  const filename = `registrations_${Date.now()}.xlsx`;
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  await workbook.xlsx.write(res);
  res.end();
}

module.exports = { generateExcel };
