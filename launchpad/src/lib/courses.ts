export type Track = "Full Stack" | "AI and ML" | "Cybersecurity";
export type Difficulty = "Beginner" | "Intermediate" | "Advanced";
export type Format = "Video" | "Text" | "Interactive";
export type Status = "Not started" | "In progress" | "Completed";

export type Course = {
  id: string;
  title: string;
  author: string;
  track: Track;
  difficulty: Difficulty;
  hours: number;
  lessons: number;
  rating: number;
  format: Format;
  status: Status;
  progress: number;
  summary: string;
};

// Sample data for the prototype.
export const COURSES: Course[] = [
  { id: "js", title: "JavaScript Essentials", author: "Zemen Labs mentors", track: "Full Stack", difficulty: "Beginner", hours: 6, lessons: 24, rating: 4.8, format: "Interactive", status: "Completed", progress: 100, summary: "Variables, functions, arrays, objects and the DOM." },
  { id: "react", title: "React Fundamentals", author: "Zemen Labs mentors", track: "Full Stack", difficulty: "Intermediate", hours: 8, lessons: 28, rating: 4.9, format: "Video", status: "In progress", progress: 64, summary: "Components, props, state and hooks by building small apps." },
  { id: "node", title: "Node.js and REST APIs", author: "Zemen Labs mentors", track: "Full Stack", difficulty: "Intermediate", hours: 9, lessons: 30, rating: 4.7, format: "Interactive", status: "Not started", progress: 0, summary: "Build and secure an Express API with validation." },
  { id: "py-data", title: "Python for Data Analysis", author: "Zemen Labs mentors", track: "AI and ML", difficulty: "Beginner", hours: 7, lessons: 22, rating: 4.8, format: "Interactive", status: "Not started", progress: 0, summary: "NumPy and Pandas on real datasets." },
  { id: "ml", title: "Intro to Machine Learning", author: "Zemen Labs mentors", track: "AI and ML", difficulty: "Intermediate", hours: 10, lessons: 26, rating: 4.9, format: "Video", status: "Not started", progress: 0, summary: "Train, evaluate and improve your first models." },
  { id: "linux", title: "Linux for Security", author: "Zemen Labs mentors", track: "Cybersecurity", difficulty: "Beginner", hours: 5, lessons: 18, rating: 4.6, format: "Interactive", status: "In progress", progress: 20, summary: "The command line, permissions and processes." },
  { id: "net", title: "Networking Fundamentals", author: "Zemen Labs mentors", track: "Cybersecurity", difficulty: "Beginner", hours: 6, lessons: 20, rating: 4.7, format: "Text", status: "Not started", progress: 0, summary: "IP, DNS, HTTP and how traffic moves." },
  { id: "websec", title: "Web Security Basics", author: "Zemen Labs mentors", track: "Cybersecurity", difficulty: "Intermediate", hours: 8, lessons: 24, rating: 4.8, format: "Text", status: "Not started", progress: 0, summary: "The most common web vulnerabilities and how to prevent them." },
  { id: "sql", title: "SQL and Database Design", author: "Zemen Labs mentors", track: "Full Stack", difficulty: "Intermediate", hours: 7, lessons: 21, rating: 4.7, format: "Interactive", status: "Not started", progress: 0, summary: "Queries, joins, normalization and indexes." },
];
