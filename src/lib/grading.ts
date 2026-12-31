import { File } from "expo-file-system";
import { ask } from "./gemini";
import { withProgress } from "./progress";

const N = { type: "NUMBER" }, S = { type: "STRING" };
const schema = { type: "OBJECT", required: ["passing", "items"], properties: { passing: N,
  items: { type: "ARRAY", items: { type: "OBJECT", required: ["id", "parentId", "name", "weight", "note"],
    properties: { id: N, parentId: N, name: S, weight: N, note: S } } } } };
const PROMPT = `Extract this class grading system as a tree. parentId is 0 for top-level items.
weight: the percentage as written, -1 if not stated. Terms or lecture/lab splits are parents.
Use these names when they mean the same thing: Quizzes, Seatwork, Assignments, Laboratory, Exams, Project, Recitation, Attendance.
passing: the raw percentage needed to pass, -1 if not stated. note: anything unclear or any special rule, else "". Never guess.`;

export const readGrading = (file: File) =>
  withProgress("your grading sheet", async () =>
    ask(["gemini-3.1-flash-lite", "gemini-3.8-flash"], await file.base64(), file.type || "application/pdf", PROMPT, schema));
