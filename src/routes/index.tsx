import { createFileRoute, Link } from "@tanstack/react-router";
import { Camera, Gift, Leaf, PlayCircle, ShieldCheck, Sparkles, Trophy, Wand2 } from "lucide-react";
const logo = { url: "/favicon.png" };
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PUNARV — AI Best Out of Waste Ideas, Tutorials & Eco Points" },
      {
        name: "description",
        content:
          "Upload a photo of household waste and PUNARV's AI suggests 25+ Best Out of Waste projects with AI video tutorials, scores and eco points you can redeem.",
      },
      { property: "og:title", content: "PUNARV — AI Best Out of Waste Ideas, Tutorials & Eco Points" },
      {
        property: "og:description",
        content: "Upload a photo of household waste and PUNARV's AI suggests 25+ Best Out of Waste projects with AI video tutorials, scores and eco points you can redeem.",
      },
      { property: "og:image", content: logo.url },
      { name: "twitter:image", content: logo.url },
    ],
  }),
  component: Landing,
});

const steps = [
  {
    icon: Camera,
    title: "Snap your waste",
    text: "Photograph bottles, cartons, cans, jars or old clothes lying unused at home.",
  },
  {
    icon: Sparkles,
    title: "Get 25+ ideas",
    text: "AI reads the materials and matches them to a curated upcycling knowledge base.",
  },
  {
    icon: PlayCircle,
    title: "Watch the AI tutorial",
    text: "A narrated 1-3 minute step-by-step tutorial, adapted to your own modifications.",
  },
  {
    icon: ShieldCheck,
    title: "Prove it & earn",
    text: "Upload your finished product, AI checks it's genuinely handmade, then you earn 50-200 eco points.",
  },
];

function Landing() {
  const { user } = useAuth();

  return (
    <>
      <SiteHeader />
      <main className="paper-texture">
        <section className="relative overflow-hidden px-4 py-16 sm:py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-primary">
                <Leaf className="h-3.5 w-3.5" /> AI-powered upcycling
              </span>
              <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.05] sm:text-6xl">
                Waste isn't the end.
                <br />
                It's the start of <span className="text-hero-gradient">creativity</span>.
              </h1>
              <p className="mt-4 max-w-md text-base text-muted-foreground sm:text-lg">
                PUNARV turns a photo of your household waste into dozens of Best Out of Waste projects — complete with
                materials, steps, AI tutorials, creativity scores and real rewards.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild size="lg">
                  <Link to={user ? "/studio" : "/auth"}>
                    <Camera className="mr-2 h-5 w-5" /> {user ? "Open the Studio" : "Start with your email"}
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link to="/leaderboard">
                    <Trophy className="mr-2 h-5 w-5" /> See leaderboard
                  </Link>
                </Button>
              </div>
              <dl className="mt-8 flex flex-wrap gap-6">
                {[
                  ["25+", "ideas per photo"],
                  ["50-200", "eco points earned"],
                  ["1-3 min", "AI tutorials"],
                ].map(([n, l]) => (
                  <div key={l}>
                    <dt className="font-display text-2xl font-extrabold text-primary">{n}</dt>
                    <dd className="text-xs font-semibold text-muted-foreground">{l}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative mx-auto max-w-sm">
              <div className="absolute -inset-6 rounded-full bg-leaf-gradient opacity-20 blur-3xl" />
              <img
                src={logo.url}
                alt="PUNARV logo: a recycling lightbulb sprouting leaves surrounded by bottles, cans and cardboard"
                className="relative w-full rounded-3xl border border-border bg-card object-cover shadow-lift"
              />
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-card px-4 py-14">
          <div className="mx-auto max-w-6xl">
            <h2 className="font-display text-3xl font-extrabold">How PUNARV works</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((s, i) => (
                <div key={s.title} className="rounded-2xl border border-border bg-background p-5 shadow-soft">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-leaf-gradient text-primary-foreground">
                    <s.icon className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                    Step {i + 1}
                  </p>
                  <p className="font-display text-lg font-bold">{s.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-14">
          <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-3">
            {[
              {
                icon: Wand2,
                title: "Modify any idea",
                text: "Add your own twist in the modification box and the AI tutorial regenerates around your change — without losing the original idea.",
              },
              {
                icon: ShieldCheck,
                title: "Genuine work only",
                text: "Proof photos are checked by AI for signs of AI generation or stock imagery, so eco points always reward real handmade craft.",
              },
              {
                icon: Gift,
                title: "Rewards that matter",
                text: "Redeem eco points for sponsored eco-friendly products, and rate every project out of 5 stars when you finish.",
              },
            ].map((f) => (
              <div key={f.title} className="rounded-2xl border border-border bg-card p-6 shadow-soft">
                <f.icon className="h-6 w-6 text-primary" />
                <p className="mt-3 font-display text-lg font-bold">{f.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="px-4 pb-20">
          <div className="mx-auto max-w-4xl rounded-3xl bg-hero-gradient p-10 text-center text-primary-foreground shadow-lift">
            <h2 className="font-display text-3xl font-extrabold">Ready to upcycle something today?</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm opacity-90">
              One email, no confirmation needed. Snap your first waste photo and watch the ideas roll in.
            </p>
            <Button asChild size="lg" variant="secondary" className="mt-6">
              <Link to={user ? "/studio" : "/auth"}>Get started free</Link>
            </Button>
          </div>
        </section>

        <footer className="border-t border-border bg-card px-4 py-8 text-center text-xs text-muted-foreground">
          <p className="font-display text-sm font-bold text-primary">PUNARV</p>
          <p className="mt-1">
            Tutorials are AI-generated for educational use. Craft techniques are inspired by publicly shared upcycling
            practices; no third-party videos are hosted or redistributed.
          </p>
        </footer>
      </main>
    </>
  );
}
