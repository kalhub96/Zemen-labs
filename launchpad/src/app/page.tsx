import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Code2, Map, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { ThemeToggle } from "@/components/theme-toggle";
import { ProductPreview } from "@/components/landing/product-preview";

export const metadata = { title: "Zemen Labs | The era of innovation" };

const steps = [
  { icon: Map, title: "Follow a roadmap", text: "See every topic from beginner to professional and always know the next step." },
  { icon: Code2, title: "Learn by doing", text: "Short lessons with exercises you run and check right away." },
  { icon: Trophy, title: "Build and earn", text: "Ship real projects, keep your streak and collect certificates." },
];

const tracks: { name: string; text: string; level: string; time: string; modules: number; tone: ChipTone }[] = [
  { name: "Full Stack Development", text: "Build complete web apps from the browser to the database.", level: "Beginner to professional", time: "9 to 12 months", modules: 14, tone: "purple" },
  { name: "AI and Machine Learning", text: "Work with data, train models and ship AI features.", level: "Beginner to professional", time: "12 to 15 months", modules: 14, tone: "blue" },
  { name: "Cybersecurity", text: "Learn to find weaknesses and defend systems safely.", level: "Beginner to professional", time: "12 to 15 months", modules: 14, tone: "amber" },
];

export default function Welcome() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/brand/zemen-mark.png" alt="" width={36} height={36} className="h-9 w-9 rounded-[8px]" />
            <span className="text-sm font-semibold">Zemen Labs</span>
          </Link>
          <nav className="ml-auto flex items-center gap-1 sm:gap-2" aria-label="Main">
            <Button variant="ghost" href="/courses" className="hidden sm:inline-flex">Courses</Button>
            <Button variant="ghost" href="/roadmaps" className="hidden sm:inline-flex">Roadmaps</Button>
            <ThemeToggle />
            <Button variant="ghost" href="/signin">Sign in</Button>
            <Button variant="primary" href="/signup">Sign up</Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-[1120px] items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
          <div>
            <Chip tone="purple">The era of innovation</Chip>
            <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Build skills. Follow your roadmap. Become production-ready.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-muted-foreground">
              Learn modern technology through structured roadmaps, hands-on courses, real-world projects, and measurable progress.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="primary" href="/signup" className="h-11 px-6">
                Start learning
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button href="/roadmaps" className="h-11 px-6">Explore roadmaps</Button>
            </div>
          </div>
          <ProductPreview />
        </section>

        <section className="border-y bg-card" aria-labelledby="how-h">
          <div className="mx-auto max-w-[1120px] px-4 py-14 sm:px-6">
            <h2 id="how-h" className="text-2xl font-semibold tracking-tight">How it works</h2>
            <ul className="mt-8 grid gap-6 md:grid-cols-3">
              {steps.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-chip-purple text-chip-purple-fg">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-[1120px] px-4 py-14 sm:px-6" aria-labelledby="tracks-h">
          <h2 id="tracks-h" className="text-2xl font-semibold tracking-tight">Choose your track</h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {tracks.map((t) => (
              <li key={t.name} className="flex flex-col rounded-[12px] border bg-card p-5">
                <Chip tone={t.tone} className="self-start">{t.level}</Chip>
                <h3 className="mt-3 text-lg font-semibold">{t.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t.text}</p>
                <p className="mt-4 text-xs text-muted-foreground">{t.time} · {t.modules} modules</p>
                <Button href="/roadmaps" className="mt-4 w-full">View roadmap</Button>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-3 px-4 py-6 sm:px-6">
          <div className="flex items-center gap-3">
            <Image src="/brand/zemen-mark.png" alt="" width={28} height={28} className="h-7 w-7 rounded-[6px]" />
            <p className="text-sm text-muted-foreground">
              Powered by <span className="font-semibold text-foreground">Zemen Labs</span>
            </p>
          </div>
          <p className="text-xs text-muted-foreground">The era of innovation</p>
        </div>
      </footer>
    </div>
  );
}
