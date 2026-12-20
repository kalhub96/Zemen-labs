"use client";

import { useState } from "react";
import { Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUser } from "@/components/auth/user-provider";
import { certificateSvg } from "@/lib/certificates";
import type { CertificateItem } from "@/lib/content";

export function CertificateActions({ cert }: { cert: CertificateItem }) {
  const { user } = useUser();
  const [msg, setMsg] = useState("");

  const download = () => {
    const blob = new Blob([certificateSvg(cert, user.name)], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${cert.credential}-certificate.svg`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg("Certificate downloaded");
  };

  const share = async () => {
    const url = `${window.location.origin}/certificates/${cert.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: cert.title, url });
        setMsg("Shared");
      } else {
        await navigator.clipboard.writeText(url);
        setMsg("Link copied");
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setMsg("Could not share. Copy the link from the address bar.");
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={download}>
          <Download className="h-4 w-4" />
          Download
        </Button>
        <Button onClick={share}>
          <Share2 className="h-4 w-4" />
          Share
        </Button>
      </div>
      <p className="mt-2 min-h-4 text-xs text-muted-foreground" role="status">
        {msg}
      </p>
    </div>
  );
}
