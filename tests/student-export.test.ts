import { expect, it, vi } from "vitest";
import ExcelJS from "exceljs";
vi.mock("../src/lib/env", () => ({ getEnv: () => ({}) }));
import { studentFilters } from "../src/lib/student-filters";
import { studentExcel } from "../src/lib/student-excel";

it("uses exact room and pending status and escapes search wildcards", () => {
  const f = studentFilters(new URLSearchParams({ grade: "3", room: "4", status: "pending", q: "%_", page: "2" }));
  expect(f.clause).toContain("s.class_name = ?");
  expect(f.clause).toContain("sub.id IS NULL");
  expect(f.args).toEqual(["%\\%\\_%", "%\\%\\_%", "%\\%\\_%", "%\\%\\_%", "3/4"]);
  expect(f.clause).not.toContain("LIMIT");
});
it("exports over one page with Thai text, leading zero IDs, status, totals and filters", async () => {
  const rows = Array.from({ length: 65 }, (_, i) => ({
    studentNumber: "001" + i, name: i ? "นักเรียน คนที่ " + i : "=1+1",
    className: "3/4", advisorName: "ครูที่ปรึกษา",
    updatedAt: i % 2 ? "2026-11-27T03:00:00Z" : null,
  }));
  const bytes = await studentExcel(rows, "ม.3 · ห้อง 4 · ทุกสถานะ", new Date("2026-11-27T03:00:00Z"));
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes as unknown as ExcelJS.Buffer);
  const sheet = book.worksheets[0];
  expect(sheet.rowCount).toBe(71);
  expect(sheet.getCell("B7").value).toBe("0010");
  expect(sheet.getCell("C7").value).toBe("=1+1");
  expect(sheet.getCell("C7").type).toBe(ExcelJS.ValueType.String);
  expect(sheet.getCell("F7").value).toBe("ยังไม่ส่ง");
  expect(sheet.getCell("F8").value).toBe("ส่งแล้ว");
  expect(sheet.getCell("G8").value).toContain("10:00");
  expect(sheet.getCell("A4").value).toContain("ทั้งหมด 65 คน");
  expect(sheet.views[0].state).toBe("frozen");
  expect(sheet.autoFilter).toBeTruthy();
});
it("produces a readable empty report with zero totals", async () => {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await studentExcel([], "ไม่มีข้อมูล") as unknown as ExcelJS.Buffer);
  expect(book.worksheets[0].getCell("A4").value).toContain("ทั้งหมด 0 คน");
});
