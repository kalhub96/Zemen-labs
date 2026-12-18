import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CertificateActions } from "@/components/certificates/certificate-actions";
import { UserName } from "@/components/auth/user-text";
import { CERTIFICATES } from "@/lib/certificates";

export function generateStaticParams() {
  return CERTIFICATES.map((c) => ({ id: c.id }));
}

export default async function CertificatePage({ params }: PageProps<"/certificates/[id]">) {
  const { id } = await params;
  const cert = CERTIFICATES.find((c) => c.id === id);
  if (!cert) notFound();

  return (
    <div className="space-y-6">
      <Link href="/certificates" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        All certificates
      </Link>

      {/* The certificate keeps its own colors in light and dark mode, like a printed page. */}
      <article
        aria-label={`Certificate: ${cert.title}`}
        className="mx-auto w-full max-w-[860px] rounded-[4px] border-[6px] border-[#0f4c3a] bg-[#fffdf7] p-2 text-[#1b2430]"
      >
        <div className="border-2 border-[#c9a227] px-6 py-10 text-center sm:px-14 sm:py-14">
          <Image src="/brand/zemen-mark.png" alt="" width={56} height={56} className="mx-auto h-14 w-14 rounded-[8px]" />
          <p className="mt-3 font-serif text-lg text-[#8a6d00]">Zemen Labs</p>
          <h1 className="mt-6 font-serif text-3xl text-[#0f4c3a] sm:text-5xl">Certificate of completion</h1>
          <p className="mt-8 text-[#4b5563]">This certifies that</p>
          <p className="mt-2 font-serif text-3xl sm:text-5xl"><UserName /></p>
          <p className="mt-6 text-[#4b5563]">has successfully completed</p>
          <p className="mt-2 font-serif text-2xl text-[#0f4c3a] sm:text-4xl">{cert.title}</p>
          <p className="mt-6 text-sm text-[#4b5563]">
            Skills: {cert.skills.join(", ")} · {cert.hours} hours of learning
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>Issued {cert.issued}</span>
            <span>Credential {cert.credential}</span>
          </div>
          <p className="mt-6 text-xs text-[#8a6d00]">The era of innovation</p>
        </div>
      </article>

      <div className="mx-auto max-w-[860px]">
        <CertificateActions cert={cert} />
        <p className="text-xs text-muted-foreground">Sample credential for the prototype. Real verification comes with the backend.</p>
      </div>
    </div>
  );
}
