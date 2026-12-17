export type Certificate = {
    id: string;
    title: string;
    issued: string;
    skills: string[];
    credential: string;
    hours: number;
};

//prototype

export const CERTIFICATES: Certificate[] = [
    {id: "js-essentials", title: "JavaScript Essentials", issued: "Nov 2, 2026", skills: ["Functions", "DOM", "Async"], credential: "ZL-2026-0042", hours: 6},
    {id: "git-github", title: "Git and GitHub", issued: "OCT 12, 2026", skills: ["Version Control", "Collaboration"], credential: "ZL-2026-0017", hours: 4},
];

export const STAGES = [
    {name: "Beginner", done:3, total: 4 },
    {name: "Intermediate", done:0, total: 3 },
    {name: "Advanced", done:0, total: 4 },
    {name: "Projects", done:0, total: 3 },
];

const esc = (s: string) =>
    s. replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function certificateSvg(c: Certificate, holder: string): string {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="850" viewBox="0 0 1200 850">
    <rect width="1200" height="850" fill="#fffdf7"/>
    <rect x="30" y="30" width="1140" height="790" fill="none" stroke="#0f4c3a" stroke-width="6"/>
    <rect x="48" y="48" width="1104" height="754" fill="none" stroke="#c9a227" stroke-width="2"/>
    <g font-family="Georgia, 'Times New Roman', serif" text-anchor="middle">
    <text x="600" y="150" font-size="30" fill="#8a6d00">Zemen Labs</text>
    <text x="600" y="215" font-size="52" fill="#0f4c3a">Certificate of completion</text>
    <text x="600" y="300" font-size="24" fill="#4b5563">This certifies that</text>
    <text x="600" y="375" font-size="58" fill="#1b2430">${esc(holder)}</text>
    <text x="600" y="440" font-size="24" fill="#4b5563">has successfully completed</text>
    <text x="600" y="515" font-size="46" fill="#0f4c3a">${esc(c.title)}</text>
    <text x="600" y="575" font-size="22" fill="#4b5563">Skills: ${esc(c.skills.join(", "))}</text>
    <text x="600" y="615" font-size="22" fill="#4b5563">${c.hours} hours of learning</text>
    <text x="300" y="730" font-size="20" fill="#1b2430">Issued ${esc(c.issued)}</text>
    <text x="900" y="730" font-size="20" fill="#1b2430">Credential ${esc(c.credential)}</text>
    <text x="600" y="775" font-size="18" fill="#8a6d00">The era of innovation</text>
    </g>
    </svg>
    `;
}