export type VideoModule = { type: "video"; title: string; url: string };
export type QuizModule = { type: "quiz"; question: string; options: string[]; answer: number };
export type CourseModule = VideoModule | QuizModule;
export function parseModules(json: unknown): CourseModule[] {
  if (!Array.isArray(json)) return [];
  return json.filter((m): m is CourseModule => !!m && typeof m === "object" && ((m as CourseModule).type === "video" || (m as CourseModule).type === "quiz"));
}
export function scoreQuiz(mods: CourseModule[], answers: Record<number, number>) {
  const qs = mods.map((m, i) => [m, i] as const).filter(([m]) => m.type === "quiz");
  if (!qs.length) return 100;
  return Math.round((qs.filter(([m, i]) => (m as QuizModule).answer === answers[i]).length / qs.length) * 100);
}
export function embedUrl(url: string) {
  const yt = url.match(/(?:youtu\.be\/|v=)([\w-]{11})/);
  return yt ? `https://www.youtube.com/embed/${yt[1]}` : url;
}
