import { CertificatesView } from "@/components/certificates/certificates-view";

export const metadata = { title: "Certificates | Zemen Labs" };

export default function CertificatesPage() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Certificates</h1>
        <p className="mt-1 text-muted-foreground">Proof of the skills you have built.</p>
      </header>
      <CertificatesView />
    </div>
  );
}
