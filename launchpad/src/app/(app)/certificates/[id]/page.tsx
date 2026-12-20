import { CertificatePage } from "@/components/certificates/certificate-page";

export const metadata = { title: "Certificate | Zemen Labs" };

export default async function Page({ params }: PageProps<"/certificates/[id]">) {
  const { id } = await params;
  return <CertificatePage id={id} />;
}
