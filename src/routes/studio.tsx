import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Clock, Gauge, ImagePlus, Leaf, Loader2, Recycle, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site-header";
import { ProjectDialog } from "@/components/project-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { suggestIdeas } from "@/lib/punarv.functions";
import type { Idea } from "@/lib/punarv.server";
import { fileToDataUrl } from "@/lib/image";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/studio")({
  head: () => ({
    meta: [
      { title: "PUNARV Studio — Scan Waste, Get 25+ Craft Ideas" },
      {
        name: "description",
        content:
          "Upload a photo of any waste material and PUNARV's AI instantly suggests 25+ Best Out of Waste projects with tutorials and scores.",
      },
      { property: "og:title", content: "PUNARV Studio" },
      { property: "og:description", content: "Turn a photo of waste into 25+ creative upcycling projects." },
    ],
  }),
  component: StudioPage,
});

function StudioPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const run = useServerFn(suggestIdeas);
  const fileRef = useRef<HTMLInputElement>(null);

  const [preview, setPreview] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [materials, setMaterials] = useState<string[]>([]);
  const [summary, setSummary] = useState("");
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [selected, setSelected] = useState<Idea | null>(null);

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/auth", replace: true });
  }, [authLoading, user, navigate]);

  const scan = async (file: File) => {
    setScanning(true);
    setIdeas([]);
    try {
      const dataUrl = await fileToDataUrl(file);
      setPreview(dataUrl);
      const res = await run({ data: { image: dataUrl } });
      setMaterials(res.materials);
      setSummary(res.materialSummary);
      setIdeas(res.ideas);
      toast.success(`${res.ideas.length} ideas found from your waste!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not analyse this photo");
    } finally {
      setScanning(false);
    }
  };

  return (
    <>
      <SiteHeader />
      <main className="paper-texture min-h-screen px-4 py-8">
        <div className="mx-auto max-w-6xl space-y-8">
          <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
              Upload your waste. Get <span className="text-hero-gradient">creative ideas</span>.
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Snap a photo of bottles, cartons, cans, jars, old clothes — anything lying unused at home.
            </p>

            <div className="mt-5 grid gap-5 md:grid-cols-[280px_1fr]">
              <div className="overflow-hidden rounded-2xl border-2 border-dashed border-primary/40 bg-muted/60">
                {preview ? (
                  <img src={preview} alt="Your uploaded waste materials" className="h-52 w-full object-cover" />
                ) : (
                  <div className="flex h-52 flex-col items-center justify-center gap-2 text-muted-foreground">
                    <ImagePlus className="h-8 w-8" />
                    <p className="text-xs font-semibold">No photo yet</p>
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-center gap-3">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void scan(file);
                  }}
                />
                <Button size="lg" disabled={scanning} onClick={() => fileRef.current?.click()}>
                  {scanning ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> AI is studying your waste…
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" /> Upload waste photo
                    </>
                  )}
                </Button>
                {materials.length ? (
                  <div>
                    <p className="mb-2 text-sm font-semibold">Detected materials</p>
                    <div className="flex flex-wrap gap-1.5">
                      {materials.map((m) => (
                        <Badge key={m} variant="secondary" className="gap-1">
                          <Recycle className="h-3 w-3" /> {m}
                        </Badge>
                      ))}
                    </div>
                    {summary ? <p className="mt-2 text-sm text-muted-foreground">{summary}</p> : null}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    PUNARV's knowledge base is built from upcycling and DIY craft techniques — materials, tools, steps,
                    safety, time and difficulty — so every suggestion is actually makeable at home.
                  </p>
                )}
              </div>
            </div>
          </section>

          {scanning ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-40 animate-pulse rounded-2xl border border-border bg-muted/70" />
              ))}
            </div>
          ) : null}

          {ideas.length ? (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-xl font-bold">
                  {ideas.length} Best Out of Waste ideas for you
                </h2>
                <p className="text-xs text-muted-foreground">Tap an idea to open its AI tutorial</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {ideas.map((idea) => (
                  <button
                    key={idea.title}
                    type="button"
                    onClick={() => setSelected(idea)}
                    className="group flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lift"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display text-base font-bold leading-tight group-hover:text-primary">
                        {idea.title}
                      </p>
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {idea.category}
                      </Badge>
                    </div>
                    <p className="line-clamp-2 text-sm text-muted-foreground">{idea.summary}</p>
                    <div className="mt-auto flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Gauge className="h-3.5 w-3.5" /> {idea.difficulty}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {idea.estMinutes} min
                      </span>
                      <span className="flex items-center gap-1 text-primary">
                        <Sparkles className="h-3.5 w-3.5" /> {idea.creativity}/10
                      </span>
                      <span className="flex items-center gap-1 text-primary">
                        <Leaf className="h-3.5 w-3.5" /> {idea.wasteReuse}/10
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </main>

      <ProjectDialog
        idea={selected}
        materials={materials}
        open={Boolean(selected)}
        onOpenChange={(v) => {
          if (!v) setSelected(null);
        }}
      />
    </>
  );
}
