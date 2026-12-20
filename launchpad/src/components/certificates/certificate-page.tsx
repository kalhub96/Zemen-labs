"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CertificateActions } from "@/components/certificates/certificate-actions";
import { UserName } from "@/components/auth/user-text";
import { issuedOn } from "@/lib/certificates";
import type { CertificateItem } from "@/lib/content";
import { useResource } from "@/lib/use-resource";

export function CertificatePage({ id }: { id: string }) {
  const { data: cert, error } = useResource<CertificateItem>(`/certificates/${id}`);
  return (
    <div className="space-y-6">
      <Link href="/certificates" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        All certificates
      </Link>
      {error ? <p role="alert" className="rounded-[12px] border bg-card p-8 text-center text-sm">Certificate not found.</p> : null}
      {!cert && !error ? <p role="status" className="text-sm text-muted-foreground">Loading certificate</p> : null}
      {cert ? (
        <>
          {/* The certificate keeps its own colors in light and dark mode, like a printed page. */}
          <article aria-label={`Certificate: ${cert.title}`} className="mx-auto w-full max-w-[860px] rounded-[4px] border-[6px] border-[#0f4c3a] bg-[#fffdf7] p-2 text-[#1b2430]">
            <div className="border-2 border-[#c9a227] px-6 py-10 text-center sm:px-14 sm:py-14">
              <Image src="/brand/zemen-mark.png" alt="" width={56} height={56} className="mx-auto h-14 w-14 rounded-[8px]" />
              <p className="mt-3 font-serif text-lg text-[#8a6d00]">Zemen Labs</p>
              <h1 className="mt-6 font-serif text-3xl text-[#0f4c3a] sm:text-5xl">Certificate of completion</h1>
              <p className="mt-8 text-[#4b5563]">This certifies that</p>
              <p className="mt-2 font-serif text-3xl sm:text-5xl"><UserName /></p>
              <p className="mt-6 text-[#4b5563]">has successfully completed</p>
              <p className="mt-2 font-serif text-2xl text-[#0f4c3a] sm:text-4xl">{cert.title}</p>
              <p className="mt-6 text-sm text-[#4b5563]">
                {cert.skills.length ? `Skills: ${cert.skills.join(", ")} · ` : ""}{cert.hours} hours of learning
              </p>
              <div className="mt-10 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>Issued {issuedOn(cert.issuedAt)}</span>
                <span>Credential {cert.credential}</span>
              </div>
              <p className="mt-6 text-xs text-[#8a6d00]">The era of innovation</p>
            </div>
          </article>
          <div className="mx-auto max-w-[860px]">
            <CertificateActions cert={cert} />
          </div>
        </>
      ) : null}
    </div>
  );
}
