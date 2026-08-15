import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  BadgeCheck,
  Camera,
  Loader2,
  ShieldAlert,
  Sparkles,
  Star,
  Wand2,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScoreMeter, StatPill } from "@/components/score-meter";
import { TutorialPlayer } from "@/components/tutorial-player";
import { startProject, verifyAndAward } from "@/lib/punarv.functions";
import type { Idea, Tutorial, Verification } from "@/lib/punarv.server";
import { supabase } from "@/integrations/supabase/client";
import { dataUrlToBlob, fileToDataUrl } from "@/lib/image";
import { useAuth } from "@/lib/auth";

export function ProjectDialog({
  idea,
  materials,
  open,
  onOpenChange,
}: {
  idea: Idea | null;
  materials: string[];
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const start = useServerFn(startProject);
  const verify = useServerFn(verifyAndAward);
  const { user, refreshProfile } = useAuth();

  const [modification, setModification] = useState("");
  const [loading, setLoading] = useState(false);
  const [tutorial, setTutorial] = useState<Tutorial | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<{
    genuine?: boolean | undefined;
    points: number;
    verification: Verification | null;
  } | null>(null);
  const [rating, setRating] = useState(0);

  const reset = () => {
    setModification("");
    setTutorial(null);
    setProjectId(null);
    setResult(null);
    setRating(0);
  };

  const generate = async () => {
    if (!idea) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await start({
        data: {
          ideaTitle: idea.title,
          ideaSummary: idea.summary,
          materials: idea.materials?.length ? idea.materials : materials,
          modification: modification.trim() || undefined,
          idea: idea as unknown as Record<string, unknown>,
        },
      });
      setTutorial(res.tutorial);
      setProjectId(res.projectId);
      toast.success("Your AI tutorial is ready!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not build the tutorial");
    } finally {
      setLoading(false);
    }
  };

  const submitProof = async (file: File) => {
    if (!projectId || !user) return;
    setVerifying(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const path = `${user.id}/${projectId}.jpg`;
      await supabase.storage.from("proofs").upload(path, dataUrlToBlob(dataUrl), {
        upsert: true,
        contentType: "image/jpeg",
      });
      const res = await verify({ data: { projectId, image: dataUrl, proofPath: path } });
      setResult({ genuine: res.genuine, points: res.points, verification: res.verification });
      await refreshProfile();
      if (res.genuine) toast.success(`Verified! You earned ${res.points} eco points 🌱`);
      else toast.error("We could not verify this as your own handmade product.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Verification failed");
    } finally {
      setVerifying(false);
    }
  };

  const saveRating = async (stars: number) => {
    setRating(stars);
    if (!projectId) return;
    await supabase.from("user_projects").update({ rating: stars }).eq("id", projectId);
    toast.success("Thanks for rating this project!");
  };

  const scores = tutorial?.scores;

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) reset();
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{idea?.title}</DialogTitle>
          <DialogDescription>{idea?.summary}</DialogDescription>
        </DialogHeader>

        {!tutorial ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <StatPill label="Difficulty" value={idea?.difficulty ?? "-"} />
              <StatPill label="Time" value={`${idea?.estMinutes ?? 0} min`} />
              <StatPill label="Category" value={idea?.category ?? "Craft"} />
              <StatPill label="Final use" value={idea?.finalUse ?? "-"} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="mb-2 flex items-center gap-2 font-display font-bold">
                  <Sparkles className="h-4 w-4 text-primary" /> Materials required
                </p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {(idea?.materials ?? []).map((m) => (
                    <li key={m}>• {m}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="mb-2 flex items-center gap-2 font-display font-bold">
                  <Wrench className="h-4 w-4 text-primary" /> Tools
                </p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {(idea?.tools ?? []).map((t) => (
                    <li key={t}>• {t}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-tech/30 bg-tech/5 p-4">
              <p className="flex items-center gap-2 font-display font-bold">
                <Wand2 className="h-4 w-4 text-tech" /> Want a small modification?
              </p>
              <p className="text-xs text-muted-foreground">
                Tweak the idea slightly (colour, size, an extra feature) — the AI tutorial and video will follow your
                change. The core project stays the same.
              </p>
              <Textarea
                value={modification}
                onChange={(e) => setModification(e.target.value)}
                placeholder="e.g. make it taller with two compartments and a jute finish instead of paint"
                maxLength={600}
              />
            </div>

            <Button onClick={generate} disabled={loading} className="w-full" size="lg">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating your AI video tutorial…
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" /> Generate AI tutorial & scores
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-5">
            <TutorialPlayer title={tutorial.title} steps={tutorial.steps} />

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
                <p className="font-display font-bold">Project scores</p>
                <ScoreMeter label="Creativity" value={scores?.creativity ?? 0} />
                <ScoreMeter label="Usefulness" value={scores?.usefulness ?? 0} />
                <ScoreMeter label="Waste reused" value={scores?.wasteReuse ?? 0} />
                <div className="grid grid-cols-2 gap-2">
                  <StatPill label="Difficulty" value={scores?.difficulty ?? "-"} />
                  <StatPill label="Time needed" value={`${scores?.estMinutes ?? 0} min`} />
                </div>
                <Badge className="bg-gold text-gold-foreground hover:bg-gold">
                  Up to {tutorial.ecoPoints} eco points
                </Badge>
              </div>

              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="mb-2 font-display font-bold">Materials & tools</p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {tutorial.materials.map((m) => (
                    <li key={m.item}>
                      • {m.item} {m.quantity ? <span className="text-foreground/70">({m.quantity})</span> : null}
                    </li>
                  ))}
                </ul>
                <Separator className="my-3" />
                <p className="text-sm text-muted-foreground">{tutorial.tools.join(", ")}</p>
                {tutorial.safety.length ? (
                  <>
                    <Separator className="my-3" />
                    <p className="mb-1 flex items-center gap-1.5 text-sm font-bold text-destructive">
                      <ShieldAlert className="h-4 w-4" /> Safety
                    </p>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      {tutorial.safety.map((s) => (
                        <li key={s}>• {s}</li>
                      ))}
                    </ul>
                  </>
                ) : null}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4">
              <p className="mb-3 font-display font-bold">Written steps</p>
              <ol className="space-y-3">
                {tutorial.steps.map((s, i) => (
                  <li key={s.title} className="flex gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-semibold">{s.title}</p>
                      <p className="text-sm text-muted-foreground">{s.instruction}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-3 rounded-2xl border border-primary/30 bg-primary/5 p-4">
              <p className="flex items-center gap-2 font-display font-bold">
                <Camera className="h-4 w-4 text-primary" /> Finished it? Claim your eco points
              </p>
              <p className="text-xs text-muted-foreground">
                Upload a photo of the product you made. PUNARV checks that it is genuinely handmade by you and not an
                AI image or a photo taken from the internet.
              </p>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                disabled={verifying}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void submitProof(file);
                }}
                className="w-full cursor-pointer rounded-xl border border-dashed border-primary/50 bg-background p-3 text-sm"
              />
              {verifying ? (
                <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <Loader2 className="h-4 w-4 animate-spin" /> Verifying authenticity…
                </p>
              ) : null}

              {result ? (
                <div
                  className={`rounded-xl border p-3 text-sm ${
                    result.genuine ? "border-primary/40 bg-primary/10" : "border-destructive/40 bg-destructive/10"
                  }`}
                >
                  <p className="flex items-center gap-2 font-bold">
                    {result.genuine ? (
                      <>
                        <BadgeCheck className="h-4 w-4 text-primary" /> Verified handmade · +{result.points} eco points
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="h-4 w-4 text-destructive" /> Not verified
                      </>
                    )}
                  </p>
                  <p className="mt-1 text-muted-foreground">{result.verification?.verdict}</p>
                  {result.verification?.reasons?.length ? (
                    <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                      {result.verification.reasons.map((r) => (
                        <li key={r}>• {r}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}

              {result?.genuine ? (
                <div>
                  <p className="mb-1 text-sm font-semibold">Rate this project</p>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-label={`${n} star`}
                        onClick={() => void saveRating(n)}
                        className="transition-transform hover:scale-110"
                      >
                        <Star
                          className={`h-6 w-6 ${n <= rating ? "fill-gold text-gold" : "text-muted-foreground"}`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
