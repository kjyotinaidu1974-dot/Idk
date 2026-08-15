import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Gift, Leaf, PackageCheck, Store } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/rewards")({
  head: () => ({
    meta: [
      { title: "PUNARV Rewards — Spend Eco Points on Green Products" },
      {
        name: "description",
        content:
          "Redeem the eco points you earned from verified upcycling projects for sponsored eco-friendly products in the PUNARV rewards store.",
      },
      { property: "og:title", content: "PUNARV Rewards Store" },
      { property: "og:description", content: "Turn eco points into real sponsored eco-friendly products." },
    ],
  }),
  component: RewardsPage,
});

type Item = {
  id: string;
  name: string;
  description: string | null;
  sponsor: string | null;
  points_cost: number;
  stock: number;
};

function RewardsPage() {
  const { profile, refreshProfile, user } = useAuth();
  const queryClient = useQueryClient();

  const { data: items } = useQuery({
    queryKey: ["store-items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_items")
        .select("id, name, description, sponsor, points_cost, stock")
        .order("points_cost");
      if (error) throw error;
      return (data ?? []) as Item[];
    },
  });

  const { data: mine } = useQuery({
    queryKey: ["redemptions", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("redemptions")
        .select("id, points_spent, created_at, store_items(name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const redeem = async (item: Item) => {
    const { error } = await supabase.rpc("redeem_item", { _item_id: item.id });
    if (error) {
      toast.error(error.message.replace(/^.*?:\s*/, ""));
      return;
    }
    toast.success(`${item.name} redeemed! The sponsor will reach out by email.`);
    await refreshProfile();
    await queryClient.invalidateQueries({ queryKey: ["store-items"] });
    await queryClient.invalidateQueries({ queryKey: ["redemptions", user?.id] });
  };

  return (
    <>
      <SiteHeader />
      <main className="paper-texture min-h-screen px-4 py-8">
        <div className="mx-auto max-w-5xl space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-hero-gradient p-6 text-primary-foreground shadow-lift">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest opacity-90">
                <Store className="h-4 w-4" /> Sponsored inventory
              </p>
              <h1 className="font-display text-3xl font-extrabold">Rewards Store</h1>
              <p className="mt-1 text-sm opacity-90">Spend the eco points you earned from verified projects.</p>
            </div>
            <div className="rounded-2xl bg-primary-foreground/15 px-5 py-3 text-center">
              <p className="text-xs font-semibold uppercase tracking-wide opacity-90">Your balance</p>
              <p className="flex items-center justify-center gap-1 font-display text-3xl font-extrabold">
                <Leaf className="h-6 w-6" /> {profile?.eco_points ?? 0}
              </p>
            </div>
          </header>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(items ?? []).map((item) => {
              const affordable = (profile?.eco_points ?? 0) >= item.points_cost && item.stock > 0;
              return (
                <div key={item.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-soft">
                  <div className="flex h-24 items-center justify-center rounded-xl bg-leaf-gradient">
                    <Gift className="h-10 w-10 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="font-display text-base font-bold">{item.name}</p>
                    {item.sponsor ? (
                      <Badge variant="secondary" className="mt-1 text-[10px]">
                        by {item.sponsor}
                      </Badge>
                    ) : null}
                    <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
                  </div>
                  <div className="mt-auto flex items-center justify-between">
                    <span className="flex items-center gap-1 font-display font-bold text-primary">
                      <Leaf className="h-4 w-4" /> {item.points_cost}
                    </span>
                    <Button size="sm" disabled={!affordable} onClick={() => void redeem(item)}>
                      {item.stock <= 0 ? "Out of stock" : affordable ? "Redeem" : "Need more points"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {mine?.length ? (
            <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
              <p className="mb-3 flex items-center gap-2 font-display font-bold">
                <PackageCheck className="h-4 w-4 text-primary" /> Your redemptions
              </p>
              <ul className="divide-y divide-border text-sm">
                {mine.map((r: { id: string; points_spent: number; created_at: string; store_items: { name: string } | null }) => (
                  <li key={r.id} className="flex items-center justify-between py-2">
                    <span>{r.store_items?.name ?? "Reward"}</span>
                    <span className="text-muted-foreground">−{r.points_spent} pts</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </main>
    </>
  );
}
