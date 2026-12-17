"use client";

import { useState } from "react";
import { Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { user } from "@/components/app-shell/nav"
import { certificateSvg, type Certificate } from "@/lib/certificates";

export function CertificateActions({ cert }: { cert: Certificate }) {
    const [msg, setMsg] = useState("");

    const donwload = () => {
        const blob = new Blob([certificateSvg(cert, user.name)], {type: "image/svg+xml"});
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${cert.id}-certificate.svg`;
        a.click();
        URL.revokeObjectURL(url);
        setMsg("Certificate downloaded!");
    };

    const share = async () => {
        const url = `${window.location.origin}/certificates/${cert.id}`;
        try{
            if (navigator.share) {
                await navigator.share({title: cert.title, url});
                setMsg("Certificate shared!");
            } else {
                await navigator.clipboard.writeText(url);
                setMsg("Certificate URL copied to clipboard!");
            }
        } catch (err) {
            if ((err as Error).name === "AbortError") return;
            setMsg("Could not share certificate. Please try again.");
        }
    };

    return (
        <div>
            <div className="flex flex-wrap gap-2">
                <Button onClick={donwload}>
                    <Download className="w-4 h-4"/>
                        Download
                </Button>
                <Button onClick={share}>
                    <Share2 className="w-4 h-4"/>
                        Share
                </Button>
            </div>
            <p className="mt-2 min-h-4 text-xs text-muted-foreground">
                {msg}
            </p>
        </div>
    );
}