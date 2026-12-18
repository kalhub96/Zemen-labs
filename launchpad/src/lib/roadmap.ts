export type NodeState = "locked" | "available" | "in-progress" | "completed";
export type Stage = "Beginner" | "Intermediate" | "Advanced" | "Professional";

export type RoadmapNode = {
  id: string;
  name: string;
  stage: Stage;
  difficulty: "Easy" | "Medium" | "Hard";
  time: string;
  state: NodeState;
};

export const STAGES: Stage[] = ["Beginner", "Intermediate", "Advanced", "Professional"];

export const NODES: RoadmapNode[] = [
  { id: "html", name: "HTML", stage: "Beginner", difficulty: "Easy", time: "1 week", state: "completed" },
  { id: "css", name: "CSS", stage: "Beginner", difficulty: "Easy", time: "2 weeks", state: "completed" },
  { id: "js", name: "JavaScript", stage: "Beginner", difficulty: "Medium", time: "4 weeks", state: "in-progress" },
  { id: "git", name: "Git and GitHub", stage: "Beginner", difficulty: "Easy", time: "1 week", state: "completed" },
  { id: "react", name: "React", stage: "Intermediate", difficulty: "Medium", time: "4 weeks", state: "available" },
  { id: "ts", name: "TypeScript", stage: "Intermediate", difficulty: "Medium", time: "2 weeks", state: "available" },
  { id: "node", name: "Node.js", stage: "Intermediate", difficulty: "Medium", time: "3 weeks", state: "available" },
  { id: "next", name: "Next.js", stage: "Advanced", difficulty: "Hard", time: "3 weeks", state: "locked" },
  { id: "rest", name: "REST APIs", stage: "Advanced", difficulty: "Medium", time: "2 weeks", state: "locked" },
  { id: "db", name: "Databases", stage: "Advanced", difficulty: "Hard", time: "4 weeks", state: "locked" },
  { id: "auth", name: "Authentication", stage: "Advanced", difficulty: "Hard", time: "2 weeks", state: "locked" },
  { id: "test", name: "Testing", stage: "Professional", difficulty: "Medium", time: "2 weeks", state: "locked" },
  { id: "docker", name: "Docker", stage: "Professional", difficulty: "Hard", time: "2 weeks", state: "locked" },
  { id: "cicd", name: "CI/CD", stage: "Professional", difficulty: "Hard", time: "2 weeks", state: "locked" },
];

export type NodeDetail = {
  overview: string;
  objectives: string[];
  prerequisites: string[];
  course: string;
  exercises: string;
  project: string;
};

// Sample detail for the JavaScript node; other nodes fall back to a generic description.
export const DETAIL: Record<string, NodeDetail> = {
  js: {
    overview:
      "The language of the web. You learn the core of JavaScript, then use it to make pages interactive.",
    objectives: [
      "Write functions and use arrays and objects with confidence",
      "Handle events and update the DOM",
      "Fetch data from an API with async and await",
    ],
    prerequisites: ["HTML", "CSS"],
    course: "JavaScript Essentials",
    exercises: "12 exercises, 4 quizzes",
    project: "Interactive Quiz App",
  },
};
