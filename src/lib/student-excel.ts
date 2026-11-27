import ExcelJS from "exceljs/dist/exceljs.min.js";

export type StudentExportRow = {
  studentNumber: string; name: string; className: string | null;
  advisorName: string | null; updatedAt: string | null;
};
export async function studentExcel(rows: StudentExportRow[], scope: string, now = new Date()) {
  const book = new ExcelJS.Workbook();
  book.creator = "EDU Pass โรงเรียนจอมทอง";
  const sheet = book.addWorksheet("รายงานนักเรียน", {
    views: [{ state: "frozen", ySplit: 6 }],
    pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: "1:6" },
  });
  sheet.columns = [8, 18, 36, 15, 45, 16, 27, 28].map(width => ({ width }));
  const submitted = rows.filter(r => r.updatedAt).length;
  const date = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" });
  const titles = [
    "รายงานการส่งหลักฐาน EDU Pass — โรงเรียนจอมทอง",
    scope,
    "ออกรายงาน: " + date.format(now) + " (เวลาไทย)",
    `ตามเงื่อนไขนี้: ทั้งหมด ${rows.length} คน · ส่งแล้ว ${submitted} คน · ยังไม่ส่ง ${rows.length - submitted} คน`,
  ];
  titles.forEach((text, i) => {
    sheet.mergeCells(i + 1, 1, i + 1, 8);
    sheet.getCell(i + 1, 1).value = text;
    sheet.getRow(i + 1).height = i === 0 ? 32 : 28;
  });
  sheet.getCell("A1").font = { name: "Tahoma", size: 16, bold: true, color: { argb: "FF065F46" } };
  sheet.getRow(6).values = ["ลำดับ", "เลขประจำตัว", "ชื่อ–นามสกุล", "ชั้น/ห้อง", "ครูที่ปรึกษา", "สถานะ", "วันที่ส่งล่าสุด (เวลาไทย)", "หมายเหตุ"];
  sheet.getRow(6).height = 32;
  rows.forEach((r, i) => {
    const row = sheet.addRow([i + 1, String(r.studentNumber), r.name, r.className ? `ม.${r.className}` : "",
      r.advisorName ?? "", r.updatedAt ? "ส่งแล้ว" : "ยังไม่ส่ง", r.updatedAt ? date.format(new Date(r.updatedAt)) : "", ""]);
    row.height = 42;
    row.getCell(2).numFmt = "@";
    row.getCell(6).fill = { type: "pattern", pattern: "solid", fgColor: { argb: r.updatedAt ? "FFD1FAE5" : "FFFFEDD5" } };
  });
  sheet.eachRow(row => row.eachCell({ includeEmpty: true }, cell => {
    if (cell.address !== "A1") cell.font = { name: "Tahoma", size: 11 };
    cell.alignment = { vertical: "middle", wrapText: true };
  }));
  sheet.getRow(6).eachCell(cell => {
    cell.font = { name: "Tahoma", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF047857" } };
  });
  sheet.autoFilter = { from: "A6", to: `H${Math.max(6, rows.length + 6)}` };
  return new Uint8Array(await book.xlsx.writeBuffer());
}
