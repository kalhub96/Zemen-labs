import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-16 items-center px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/brand/zemen-mark.png" alt="" width={36} height={36} className="h-9 w-9 rounded-[8px]" />
          <span className="text-sm font-semibold">Zemen Labs</span>
        </Link>
        <ThemeToggle className="ml-auto" />
      </header>
      <main className="grid flex-1 place-items-center px-4 pb-16">
        <div className="w-full max-w-[400px] rounded-[12px] border bg-card p-6 sm:p-8">{children}</div>
      </main>
    </div>
  );
}
