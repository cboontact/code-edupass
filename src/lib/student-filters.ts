import { likeEscape } from "./db";

export function studentFilters(params: URLSearchParams) {
  const q = (params.get("q") ?? "").trim().slice(0, 100);
  const status = params.get("status");
  const grade = /^\d+$/.test(params.get("grade") ?? "") ? params.get("grade")! : "";
  const room = /^\d+$/.test(params.get("room") ?? "") ? params.get("room")! : "";
  const where: string[] = []; const args: string[] = [];
  if (q) { where.push("(s.full_name LIKE ? ESCAPE '\\' OR s.student_number LIKE ? ESCAPE '\\' OR s.class_name LIKE ? ESCAPE '\\' OR s.advisor_name LIKE ? ESCAPE '\\')"); const value = `%${likeEscape(q)}%`; args.push(value, value, value, value); }
  if (status === "submitted") where.push("sub.id IS NOT NULL");
  if (status === "pending") where.push("sub.id IS NULL");
  if (grade && room) { where.push("s.class_name = ?"); args.push(`${grade}/${room}`); }
  else if (grade) { where.push("s.class_name LIKE ? ESCAPE '\\'"); args.push(`${likeEscape(grade)}/%`); }
  else if (room) { where.push("s.class_name LIKE ? ESCAPE '\\'"); args.push(`%/${likeEscape(room)}`); }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  return { clause, args, q, grade, room, status };
}
