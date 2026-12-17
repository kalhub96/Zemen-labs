import { Award, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import { CertificateActions } from "@/components/certificates/certificate-actions";
import { CERTIFICATES, STAGES } from "@/lib/certificates";

export const metadata = { title: "Certificates | Zemen Labs" };

const card = "rounded-[12px] border bg-card p-5";

export default function CertificatesPage() {
    return (
        <div className="space-y-8">
            <header>
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Certificates</h1>
                <p className="mt-1 text-muted-foreground">Proof of the skills you have built.</p>
            </header>

            <section aria-labelledby="earned-h">
                <h2 id="earned-h" className="text-base font-semibold">
                    Earned <span className="ml-1 text-sm font-normal text-muted-foreground">{CERTIFICATES.length}</span>
                </h2>
                <ul className="mt-3 grid gap-3">
                    {CERTIFICATES.map((c) => (
                        <li key={c.id} className={card}>
                            <div className="flex item-start gap-3">
                                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-chip-amber-fg">
                                    <Award className="h-5 w-5"/>
                                </span>
                                <div className="min-w-0">
                                    <h3 className="text-xs text-muted-foreground">{c.title}</h3>
                                    <p className="text-xs text-muted-foreground">
                                        Issued {c.issued} . {c.hours} hours . {c.credential}
                                    </p>
                                </div>
                            </div>
                            <div>
                                {c.skills.map((s) => (
                                    <Chip key={s}>{s}</Chip>
                                ))} 
                            </div> 
                            <div className="mt-4 flex flex-wrap items-start gap-2">
                                <Button href={`/certificates/${c.id}`}>View</Button>
                                    <CertificateActions cert={c}/>
                            </div>
                        </li>
                    ))}
                </ul>
                <p className="mt-3 text-xs text-muted-foreground"> Sample credentials for the prototype</p>
            </section>

            <section aria-labelledby="stages-h">
                <h2 id="stages-h" className="text-base font-semibold">Full Stack track certificates</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    Finish a stage to earn its certificate. Finish all four to earn the full track certificate.
                </p>
                <ul>
                    {STAGES.map((s) => {
                        const started = s.done > 0;
                        return (
                            <li key={s.name} className={card}>
                                <div className="flex item-center justify-between gap-3">
                                    <h3 className="font-semibold">{s.name} stage</h3>
                                    {started ? (
                                        <Chip tone="purple">In progress</Chip>
                                    ):(
                                        <Chip>
                                            <Lock className="h-3 w-3"/>
                                            Locked
                                        </Chip>
                                    )}
                                </div>
                                <div>
                                    <Progress value={(s.done / s.total)* 100} label={`${s.name} stage progress`} className="flex-1"/>
                                    <span className="text-xs tabular-nums text-muted-foreground">
                                        {s.done} of {s.total} topics
                                    </span>
                                </div>
                            </li>
                        )
                    })}
                </ul>
            </section>
        </div>
    )
}