import { FEATURES } from "@/lib/features";
import {
  Award,
  BookOpen,
  Code2,
  Compass,
  LayoutGrid,
  Map,
  Settings,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { label: string; href: string; icon: LucideIcon; badge?: number; also?: string[]; adminOnly?: boolean; enabled?: boolean };

const ALL_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { label: "Explore courses", href: "/courses", icon: Compass },
  { label: "My learning", href: "/learning", icon: BookOpen, badge: 3, also: ["/lesson", "/exercise"] },
  { label: "Roadmaps", href: "/roadmaps", icon: Map },
  { label: "Projects", href: "/projects", icon: Code2 },
  { label: "Certificates", href: "/certificates", icon: Award },
  { label: "Club", href: "/club", icon: Users, badge: 3, enabled: FEATURES.club },
  { label: "Admin", href: "/admin", icon: ShieldCheck, adminOnly: true },
  { label: "Settings", href: "/settings", icon: Settings },
];

export const NAV = ALL_NAV.filter((n) => n.enabled !== false);

export const user = {
  name: "Dawit Alemu",
  first: "Dawit",
  initials: "DA",
  role: "Zemen Labs member",
  streak: 12,
};
