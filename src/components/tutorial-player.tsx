import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { TutorialStep } from "@/lib/punarv.server";

/**
 * AI-generated step-by-step video tutorial: original AI illustrations per step,
 * timed like a 1-3 minute video with AI narration read aloud.
 */
export function TutorialPlayer({ title, steps }: { title: string; steps: TutorialStep[] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const step = steps[index];
  const totalSeconds = steps.reduce((sum, s) => sum + (s.seconds || 20), 0);

  const speak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || muted) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.95;
    utter.pitch = 1;
    window.speechSynthesis.speak(utter);
  };

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    if (!playing || !step) return;
    setElapsed(0);
    speak(step.narration || step.instruction);
    timer.current = setInterval(() => {
      setElapsed((e) => {
        const limit = step.seconds || 20;
        if (e + 1 >= limit) {
          if (index < steps.length - 1) setIndex((i) => i + 1);
          else setPlaying(false);
          return 0;
        }
        return e + 1;
      });
    }, 1000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, index, steps.length]);

  const go = (next: number) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setIndex(Math.max(0, Math.min(steps.length - 1, next)));
    setElapsed(0);
  };

  if (!step) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
      <div className="relative aspect-video w-full overflow-hidden bg-muted">
        {step.image ? (
          <img
            src={step.image}
            alt={`${title} — step ${index + 1}: ${step.title}`}
            className={`h-full w-full object-cover transition-transform duration-[9000ms] ease-out ${playing ? "scale-110" : "scale-100"}`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-leaf-gradient p-6 text-center">
            <p className="font-display text-lg font-bold text-primary-foreground">{step.title}</p>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-foreground/85 to-transparent p-4 pt-10">
          <p className="text-xs font-bold uppercase tracking-wider text-primary-foreground/80">
            Step {index + 1} of {steps.length}
          </p>
          <p className="font-display text-lg font-bold text-primary-foreground">{step.title}</p>
          <p className="mt-1 line-clamp-3 text-sm text-primary-foreground/90">{step.narration || step.instruction}</p>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <Progress value={((elapsed || 0) / (step.seconds || 20)) * 100} className="h-1.5" />
        <div className="flex items-center gap-2">
          <Button size="icon" variant="secondary" onClick={() => go(index - 1)} aria-label="Previous step">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            onClick={() => {
              if (playing && typeof window !== "undefined" && "speechSynthesis" in window)
                window.speechSynthesis.cancel();
              setPlaying(!playing);
            }}
            className="flex-1"
          >
            {playing ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
            {playing ? "Pause tutorial" : "Play AI tutorial"}
          </Button>
          <Button size="icon" variant="secondary" onClick={() => go(index + 1)} aria-label="Next step">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={muted ? "Unmute narration" : "Mute narration"}
            onClick={() => {
              if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
              setMuted(!muted);
            }}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Runtime ≈ {Math.floor(totalSeconds / 60)}m {totalSeconds % 60}s · AI-generated visuals and narration —
          no copyrighted video is used.
        </p>
        {step.mistake ? (
          <p className="rounded-xl border border-gold/40 bg-gold/15 px-3 py-2 text-sm text-foreground">
            <span className="font-bold">Common mistake:</span> {step.mistake}
          </p>
        ) : null}
      </div>
    </div>
  );
}
