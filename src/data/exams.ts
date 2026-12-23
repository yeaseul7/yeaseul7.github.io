import { validateExam } from "../utils/exam.mjs";

export const exams = Object.entries(
  import.meta.glob("./exams/*.json", { eager: true, import: "default" }),
).map(([path, data]) => ({
  slug: path
    .split("/")
    .pop()!
    .replace(/\.json$/, ""),
  exam: validateExam(data),
}));
