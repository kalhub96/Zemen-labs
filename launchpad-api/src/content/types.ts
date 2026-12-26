export type LessonContent = { title: string; minutes: number; body: string };
export type CourseContent = {
  title: string;
  track: "Full Stack" | "AI and ML" | "Cybersecurity";
  summary: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  format: "Interactive" | "Text" | "Video";
  skills: string[];
  lessons: LessonContent[];
};
