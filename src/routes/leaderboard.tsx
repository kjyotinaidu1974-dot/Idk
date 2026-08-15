import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Globe2, Leaf, Medal, Trophy } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/leaderboard")({
  head: () => ({
    meta: [
      { title: "PUNARV Global Eco Points Leaderboard" },
      {
        name: "description",
        content: "See the world's top upcyclers on PUNARV, ranked by eco points earned from verified waste projects.",
      },
      { property: "og:title", content: "PUNARV Global Leaderboard" },
      { property: "og:description", content: "Top eco point earners from around the world." },
    ],
  }),
  component: LeaderboardPage,
});

type Row = { id: string; display_name: string; country: string | null; eco_points: number; completed_projects: number };

function LeaderboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("leaderboard")
        .select("id, display_name, country, eco_points, completed_projects")
        .order("eco_points", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const medal = (i: number) =>
    i === 0 ? "text-gold" : i === 1 ? "text-muted-foreground" : i === 2 ? "text-tech" : "text-transparent";

  return (
    <>
      <SiteHeader />
      <main className="paper-texture min-h-screen px-4 py-8">
        <div className="mx-auto max-w-3xl space-y-6">
          <header className="rounded-3xl bg-hero-gradient p-6 text-primary-foreground shadow-lift">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest opacity-90">
              <Globe2 className="h-4 w-4" /> Worldwide
            </p>
            <h1 className="font-display text-3xl font-extrabold">Eco Points Leaderboard</h1>
            <p className="mt-1 text-sm opacity-90">
              Every verified handmade project earns 50-200 eco points. Climb the ranks by reusing more waste.
            </p>
          </header>

          <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
            {isLoading ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-12 animate-pulse rounded-xl bg-muted" />
                ))}
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {(data ?? []).map((row, i) => (
                  <li
                    key={row.id}
                    className={`flex items-center gap-3 px-4 py-3 ${row.id === user?.id ? "bg-primary/10" : ""}`}
                  >
                    <span className="w-6 text-center font-display text-sm font-bold text-muted-foreground">
                      {i + 1}
                    </span>
                    <Medal className={`h-5 w-5 ${medal(i)}`} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">
                        {row.display_name}
                        {row.id === user?.id ? <span className="ml-1 text-xs text-primary">(you)</span> : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {row.completed_projects} verified project{row.completed_projects === 1 ? "" : "s"}
                        {row.country ? ` · ${row.country}` : ""}
                      </p>
                    </div>
                    <span className="flex items-center gap-1 font-display font-bold text-primary">
                      <Leaf className="h-4 w-4" /> {row.eco_points}
                    </span>
                  </li>
                ))}
                {!data?.length ? (
                  <li className="flex flex-col items-center gap-2 p-10 text-center text-muted-foreground">
                    <Trophy className="h-8 w-8" />
                    <p className="text-sm">No eco points yet — be the first to complete a project!</p>
                  </li>
                ) : null}
              </ul>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
