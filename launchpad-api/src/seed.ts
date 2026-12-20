import { loadConfig } from "./config.js";
import { connect } from "./db.js";
import { FULLSTACK } from "./content/fullstack.generated.js";
import { VIDEOS } from "./content/videos.js";
import { syncFullStack, type NodePlan } from "./lib/fullstack-sync.js";

// Usage: npm run seed -- smu-cs
// Adds the starter courses and events to a club. Skips anything the club already has.
const slug = process.argv[2];
if (!slug) {
  console.error("Usage: npm run seed -- <club-slug>");
  process.exit(1);
}

const cfg = loadConfig();
const db = await connect(cfg.MONGODB_URI, cfg.MONGODB_DB);
const tenant = await db.tenants.findOne({ slug });
if (!tenant) {
  console.error(`No club with slug "${slug}". Create it first with POST /tenants.`);
  await db.client.close();
  process.exit(1);
}

const now = new Date();
type Track = "Full Stack" | "AI and ML" | "Cybersecurity";
type Level = "Beginner" | "Intermediate" | "Advanced";
type Format = "Video" | "Text" | "Interactive";
const SAMPLE: { title: string; track: Track; difficulty: Level; format: Format; summary: string; skills: string[]; lessons: string[] }[] = [
  { title: "HTML and CSS Basics", track: "Full Stack", difficulty: "Beginner", format: "Interactive", summary: "Build and style your first web pages.", skills: ["HTML", "CSS", "Layout"], lessons: ["How the web works", "HTML structure", "Text, links and images", "CSS selectors", "Flexbox layout", "Make it responsive"] },
  { title: "JavaScript Essentials", track: "Full Stack", difficulty: "Beginner", format: "Interactive", summary: "Variables, functions, arrays, objects and the DOM.", skills: ["Functions", "DOM", "Async"], lessons: ["Variables and types", "Functions", "Arrays and objects", "The DOM", "Events", "Fetch and async"] },
  { title: "Git and GitHub", track: "Full Stack", difficulty: "Beginner", format: "Video", summary: "Version control and teamwork with branches and pull requests.", skills: ["Branching", "Pull requests"], lessons: ["Why version control", "Commits", "Branches", "Remotes", "Pull requests"] },
  { title: "React Fundamentals", track: "Full Stack", difficulty: "Intermediate", format: "Video", summary: "Components, props, state and hooks by building small apps.", skills: ["Components", "State", "Hooks"], lessons: ["Thinking in components", "Props", "State with useState", "Effects", "Forms", "Lists and keys"] },
  { title: "Node.js and REST APIs", track: "Full Stack", difficulty: "Intermediate", format: "Interactive", summary: "Build and secure an Express API with validation.", skills: ["Express", "REST", "Validation"], lessons: ["Node basics", "Routing with Express", "Validation", "Errors", "Authentication"] },
  { title: "SQL and Database Design", track: "Full Stack", difficulty: "Intermediate", format: "Interactive", summary: "Queries, joins, normalization and indexes.", skills: ["Queries", "Joins", "Indexes"], lessons: ["Tables and keys", "SELECT", "Joins", "Normalization", "Indexes"] },
  { title: "Python for Data Analysis", track: "AI and ML", difficulty: "Beginner", format: "Interactive", summary: "NumPy and Pandas on real datasets.", skills: ["NumPy", "Pandas"], lessons: ["Python refresher", "NumPy arrays", "Pandas dataframes", "Cleaning data", "Charts"] },
  { title: "Intro to Machine Learning", track: "AI and ML", difficulty: "Intermediate", format: "Video", summary: "Train, evaluate and improve your first models.", skills: ["Models", "Evaluation"], lessons: ["What is ML", "Regression", "Classification", "Evaluating models", "Avoiding overfitting"] },
  { title: "Linux for Security", track: "Cybersecurity", difficulty: "Beginner", format: "Interactive", summary: "The command line, permissions and processes.", skills: ["Shell", "Permissions"], lessons: ["The shell", "Files and permissions", "Processes", "Users and groups", "Logs"] },
  { title: "Networking Fundamentals", track: "Cybersecurity", difficulty: "Beginner", format: "Text", summary: "IP, DNS, HTTP and how traffic moves.", skills: ["IP", "DNS", "HTTP"], lessons: ["Layers", "IP addressing", "DNS", "HTTP", "Inspecting traffic"] },
  { title: "Web Security Basics", track: "Cybersecurity", difficulty: "Intermediate", format: "Text", summary: "The most common web vulnerabilities and how to prevent them.", skills: ["XSS", "Injection", "Sessions"], lessons: ["Threat thinking", "Injection", "Cross site scripting", "Sessions and cookies", "Hardening checklist"] },
];

const courseIds = new Map<string, import("mongodb").ObjectId>();
if ((await db.courses.countDocuments({ tenantId: tenant._id })) === 0) {
  let n = 0;
  for (const s of SAMPLE) {
    const minutes = 20 + (n++ % 3) * 5;
    const { insertedId } = await db.courses.insertOne({
      tenantId: tenant._id, title: s.title, summary: s.summary, track: s.track, difficulty: s.difficulty, format: s.format, skills: s.skills,
      author: "Zemen Labs mentors", status: "published", lessons: s.lessons.length, hours: Math.round(((s.lessons.length * minutes) / 60) * 10) / 10, createdAt: now, updatedAt: now,
    } as never);
    courseIds.set(s.title, insertedId);
    await db.lessons.insertMany(
      s.lessons.map((title, i) => ({
        tenantId: tenant._id, courseId: insertedId, title, minutes, order: i + 1, createdAt: now, updatedAt: now,
        body: `${title}\n\nRead the notes, try the examples on your own machine, then mark the lesson done.\n\nThis is sample text. Admins can replace it under Admin, Courses, Lessons.`,
      })) as never,
    );
  }
  console.log(`Added ${SAMPLE.length} courses with lessons`);
} else {
  for (const c of await db.courses.find({ tenantId: tenant._id }).toArray()) courseIds.set(c.title, c._id);
  console.log("Courses already exist, skipped");
}

type NodeSeed = [name: string, stage: "Beginner" | "Intermediate" | "Advanced" | "Professional", difficulty: "Easy" | "Medium" | "Hard", time: string, course: string | null, overview: string];
const roadmap = (title: string, track: Track, summary: string, nodes: NodeSeed[]) => ({
  tenantId: tenant._id, title, track, summary, status: "published" as const, createdAt: now, updatedAt: now,
  nodes: nodes.map(([name, stage, difficulty, time, course, overview], i) => ({
    id: `seed${i + 1}`.padEnd(12, "0"), name, stage, difficulty, time, overview, objectives: [], courseId: course ? (courseIds.get(course) ?? null) : null,
  })),
});
if ((await db.roadmaps.countDocuments({ tenantId: tenant._id })) === 0) {
  await db.roadmaps.insertMany([
    roadmap("Full Stack Development", "Full Stack", "From your first web page to deploying a full application.", [
      ["HTML and CSS", "Beginner", "Easy", "2 weeks", "HTML and CSS Basics", "Structure and style web pages."],
      ["JavaScript", "Beginner", "Medium", "4 weeks", "JavaScript Essentials", "The language of the web."],
      ["Git and GitHub", "Beginner", "Easy", "1 week", "Git and GitHub", "Track changes and work in a team."],
      ["React", "Intermediate", "Medium", "4 weeks", "React Fundamentals", "Build interfaces from components."],
      ["TypeScript", "Intermediate", "Medium", "2 weeks", null, "Add types to JavaScript."],
      ["Node.js and APIs", "Intermediate", "Medium", "3 weeks", "Node.js and REST APIs", "Write the server side."],
      ["Databases", "Advanced", "Hard", "4 weeks", "SQL and Database Design", "Store and query data."],
      ["Next.js", "Advanced", "Hard", "3 weeks", null, "Full stack React framework."],
      ["Testing", "Professional", "Medium", "2 weeks", null, "Prove that it works."],
      ["Docker and CI/CD", "Professional", "Hard", "3 weeks", null, "Ship it with confidence."],
    ]),
    roadmap("Cybersecurity", "Cybersecurity", "Learn how systems work, then how they break.", [
      ["Linux", "Beginner", "Easy", "2 weeks", "Linux for Security", "Work comfortably in a shell."],
      ["Networking", "Beginner", "Medium", "3 weeks", "Networking Fundamentals", "Understand how traffic moves."],
      ["Web security", "Intermediate", "Medium", "3 weeks", "Web Security Basics", "Common web vulnerabilities."],
    ]),
    roadmap("AI and Machine Learning", "AI and ML", "Data first, then models.", [
      ["Python for data", "Beginner", "Easy", "3 weeks", "Python for Data Analysis", "NumPy and Pandas."],
      ["Machine learning", "Intermediate", "Hard", "5 weeks", "Intro to Machine Learning", "Your first models."],
    ]),
  ] as never);
  console.log("Added 3 roadmaps");
} else console.log("Roadmaps already exist, skipped");

if ((await db.announcements.countDocuments({ tenantId: tenant._id })) === 0) {
  const admin = await db.users.findOne({ tenantId: tenant._id, role: "admin" });
  if (admin) {
    await db.announcements.insertMany([
      { tenantId: tenant._id, title: "Welcome to Zemen Labs", body: "Pick a course, tick off lessons as you go and earn a certificate for every course you finish.", pinned: true, authorId: admin._id, createdAt: now, updatedAt: now },
      { tenantId: tenant._id, title: "Project reviews are open", body: "Submit your Task Management Application from the Projects page. Mentors reply with feedback.", pinned: false, authorId: admin._id, createdAt: now, updatedAt: now },
    ] as never);
    console.log("Added 2 announcements");
  }
} else console.log("Announcements already exist, skipped");

if ((await db.events.countDocuments({ tenantId: tenant._id })) === 0) {
  const inDays = (d: number, hour: number) => { const t = new Date(); t.setUTCDate(t.getUTCDate() + d); t.setUTCHours(hour, 0, 0, 0); return t; };
  await db.events.insertMany([
    { tenantId: tenant._id, title: "Git and GitHub for teams", kind: "Workshop", startsAt: inDays(3, 6), place: "Computer lab 2", description: "Branches, pull requests and code review with a real repo.", capacity: 40, createdAt: now, updatedAt: now },
    { tenantId: tenant._id, title: "React study session", kind: "Study session", startsAt: inDays(8, 13), place: "Library room B", description: "Bring your questions. We build one small app together.", capacity: null, createdAt: now, updatedAt: now },
    { tenantId: tenant._id, title: "Club hackathon: build for campus", kind: "Hackathon", startsAt: inDays(22, 5), place: "Main hall", description: "Teams of three or four. Build something useful for campus.", capacity: 60, createdAt: now, updatedAt: now },
  ] as never);
  console.log("Added 3 events");
} else console.log("Events already exist, skipped");

// The Full Stack path is kept in step with the packed lesson content every time. Lesson ids and member progress are kept.
if (FULLSTACK.length) {
  const nodes: NodePlan[] = [
    ["HTML and CSS", "Beginner", "Easy", "3 weeks", "HTML and CSS Basics", "Structure and style your first web pages.", ["Write semantic HTML", "Style with CSS", "Build responsive layouts with flexbox and grid"]],
    ["JavaScript", "Beginner", "Medium", "4 weeks", "JavaScript Essentials", "The language of the web.", ["Use variables, functions, arrays and objects", "Change a page with the DOM and events", "Work with async code"]],
    ["Git and GitHub", "Beginner", "Easy", "1 week", "Git and GitHub", "Track changes and work in a team.", ["Commit, branch and merge", "Push to GitHub and open pull requests"]],
    ["React", "Intermediate", "Medium", "4 weeks", "React Fundamentals", "Build interfaces from components.", ["Write components with props and state", "Fetch data with effects", "Build a small app"]],
    ["TypeScript", "Intermediate", "Medium", "2 weeks", "TypeScript Basics", "Add types to JavaScript.", ["Describe data with types", "Use unions, generics and utility types"]],
    ["Node.js and REST APIs", "Advanced", "Medium", "4 weeks", "Node.js and REST APIs", "Write the server side.", ["Build an Express API", "Validate input and handle errors", "Store users safely"]],
    ["Databases", "Advanced", "Hard", "3 weeks", "SQL and Database Design", "Store and query data.", ["Query with SELECT and joins", "Design tables and indexes"]],
    ["Docker and deployment", "Professional", "Hard", "2 weeks", "Docker and Deployment", "Ship it with confidence.", ["Containerize an app", "Deploy with HTTPS"]],
    ["Testing", "Professional", "Medium", "2 weeks", null, "Prove that it works.", []],
    ["CI/CD", "Professional", "Hard", "2 weeks", null, "Automate checks and releases.", []],
  ];
  const r = await syncFullStack(db, tenant._id, FULLSTACK, VIDEOS, { title: "Full Stack Development", summary: "From your first web page to deploying a full application.", nodes });
  console.log(`Full Stack content: ${r.added} courses added, ${r.updated} updated, ${r.lessons} lessons in sync`);
}

await db.client.close();
