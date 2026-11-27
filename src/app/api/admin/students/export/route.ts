import { jsonError, requireAdmin } from "@/lib/api";
import { getEnv } from "@/lib/env";
import { studentFilters } from "@/lib/student-filters";
import { studentExcel, type StudentExportRow } from "@/lib/student-excel";

export async function GET(req: Request) {
  const auth = await requireAdmin(req); if (auth instanceof Response) return auth;
  const { clause, args, grade, room, status, q } = studentFilters(new URL(req.url).searchParams);
  try {
    const { results } = await getEnv().DB.prepare(
      `SELECT s.student_number AS studentNumber, s.full_name AS name, s.class_name AS className,
       s.advisor_name AS advisorName, sub.updated_at AS updatedAt
       FROM students s LEFT JOIN student_submissions sub ON sub.student_id = s.id
       ${clause} ORDER BY COALESCE(s.class_name, ''), s.student_number`,
    ).bind(...args).all<StudentExportRow>();
    const statusLabel = status === "submitted" ? "ส่งแล้ว" : status === "pending" ? "ยังไม่ส่ง" : "ทุกสถานะ";
    const scope = [grade ? `ม.${grade}` : "ทุกระดับชั้น", room ? `ห้อง ${room}` : "ทุกห้อง", statusLabel, q ? `ค้นหา: ${q}` : ""].filter(Boolean).join(" · ");
    const now = new Date();
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    const filename = `EduPass_${grade ? "ม" + grade : "ทุกชั้น"}${room ? "-" + room : ""}_${statusLabel}_${date}.xlsx`;
    const bytes = await studentExcel(results, scope, now);
    return new Response(bytes, { headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="EduPass-students.xlsx"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "private, no-store",
    } });
  } catch (error) {
    console.error("Student export failed", error);
    return jsonError(500, "ส่งออก Excel ไม่สำเร็จ กรุณาลองใหม่");
  }
}
