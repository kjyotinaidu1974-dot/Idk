import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, FolderOpen, Leaf, Star } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/projects")({
  head: () => ({
    meta: [
      { title: "My PUNARV Projects — Upcycling History & Eco Points" },
      {
        name: "description",
        content: "Track every Best Out of Waste project you started or completed on PUNARV, with ratings and eco points earned.",
      },
      { property: "og:title", content: "My PUNARV Projects" },
      { property: "og:description", content: "Your upcycling history, ratings and eco points." },
    ],
  }),
  component: ProjectsPage,
});

type Row = {
  id: string;
  idea_title: string;
  status: string;
  points_awarded: number;
  rating: number | null;
  created_at: string;
  detected_materials: string[];
  modification: string | null;
};

function ProjectsPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["my-projects", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_projects")
        .select("id, idea_title, status, points_awarded, rating, created_at, detected_materials, modification")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  return (
    <>
      <SiteHeader />
      <main className="paper-texture min-h-screen px-4 py-8">
        <div className="mx-auto max-w-3xl space-y-5">
          <h1 className="font-display text-3xl font-extrabold">My projects</h1>

          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-2xl bg-muted" />
              ))}
            </div>
          ) : data?.length ? (
            <ul className="space-y-3">
              {data.map((p) => (
                <li key={p.id} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-display text-base font-bold">{p.idea_title}</p>
                    <Badge variant={p.status === "verified" ? "default" : "secondary"} className="gap-1">
                      {p.status === "verified" ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {p.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {p.detected_materials.join(", ")} · {new Date(p.created_at).toLocaleDateString()}
                  </p>
                  {p.modification ? (
                    <p className="mt-2 text-sm text-muted-foreground">Your twist: {p.modification}</p>
                  ) : null}
                  <div className="mt-2 flex items-center gap-4 text-sm font-semibold">
                    <span className="flex items-center gap-1 text-primary">
                      <Leaf className="h-4 w-4" /> {p.points_awarded} pts
                    </span>
                    {p.rating ? (
                      <span className="flex items-center gap-1 text-gold">
                        <Star className="h-4 w-4 fill-current" /> {p.rating}/5
                      </span>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-3xl border border-border bg-card p-12 text-center text-muted-foreground">
              <FolderOpen className="h-8 w-8" />
              <p className="text-sm">No projects yet. Upload a waste photo in the Studio to start!</p>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
