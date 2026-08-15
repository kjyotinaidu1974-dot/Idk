import { aiIllustration, aiJson, SUGGEST_SYSTEM, TUTORIAL_SYSTEM, VERIFY_SYSTEM } from "./ai.server";

export type Idea = {
  title: string;
  summary: string;
  category: string;
  difficulty: string;
  estMinutes: number;
  creativity: number;
  usefulness: number;
  wasteReuse: number;
  materials: string[];
  tools: string[];
  finalUse: string;
};

export type TutorialStep = {
  title: string;
  instruction: string;
  narration: string;
  mistake: string;
  seconds: number;
  visual: string;
  image?: string | null;
};

export type Tutorial = {
  title: string;
  overview: string;
  materials: { item: string; quantity: string }[];
  tools: string[];
  steps: TutorialStep[];
  safety: string[];
  finalUse: string;
  scores: {
    creativity: number;
    usefulness: number;
    wasteReuse: number;
    difficulty: string;
    estMinutes: number;
  };
  ecoPoints: number;
};

export type Verification = {
  authentic: boolean;
  confidence: number;
  matchesProject: boolean;
  reasons: string[];
  craftQuality: number;
  wasteReuseObserved: number;
  verdict: string;
};

const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Math.round(Number.isFinite(n) ? n : min)));

/** Compact knowledge-base grounding text built from the seeded projects. */
export async function knowledgeBaseDigest(
  supabase: { from: (t: string) => any },
): Promise<string> {
  const { data } = await supabase
    .from("kb_projects")
    .select("title, summary, waste_types, materials, tools, difficulty, est_minutes, safety, common_mistakes, final_use, source_channel")
    .limit(60);
  if (!data?.length) return "";
  const lines = (data as any[]).map(
    (k) =>
      `- ${k.title} [${(k.waste_types ?? []).join(", ")}] ${k.difficulty}/${k.est_minutes}min :: ${k.summary} | materials: ${(k.materials ?? []).join(", ")} | tools: ${(k.tools ?? []).join(", ")} | safety: ${(k.safety ?? []).join("; ")} | mistakes: ${(k.common_mistakes ?? []).join("; ")} | use: ${k.final_use ?? ""}`,
  );
  return `INTERNAL KNOWLEDGE BASE (curated from upcycling/DIY craft channels — use it as reference, style and grounding):\n${lines.join("\n")}`;
}

export async function suggestIdeasFromPhoto(imageDataUrl: string, kb: string) {
  const result = await aiJson<{ materials: string[]; materialSummary: string; ideas: Idea[] }>(
    `${SUGGEST_SYSTEM}\n\n${kb}`,
    [
      {
        type: "text",
        text: "Identify the waste materials in this photo and give me at least 25 Best Out of Waste project ideas I can make from them.",
      },
      { type: "image_url", image_url: { url: imageDataUrl } },
    ],
  );
  return {
    materials: result.materials ?? [],
    materialSummary: result.materialSummary ?? "",
    ideas: (result.ideas ?? []).map((i) => ({
      ...i,
      creativity: clamp(i.creativity, 1, 10),
      usefulness: clamp(i.usefulness, 1, 10),
      wasteReuse: clamp(i.wasteReuse, 1, 10),
      estMinutes: clamp(i.estMinutes, 5, 600),
      materials: i.materials ?? [],
      tools: i.tools ?? [],
    })),
  };
}

export async function buildTutorial(input: {
  ideaTitle: string;
  ideaSummary: string;
  materials: string[];
  modification?: string;
  kb: string;
}): Promise<Tutorial> {
  const tutorial = await aiJson<Tutorial>(`${TUTORIAL_SYSTEM}\n\n${input.kb}`, [
    {
      type: "text",
      text: `Project: ${input.ideaTitle}\nWhat it is: ${input.ideaSummary}\nWaste materials the user has: ${input.materials.join(", ")}\nUser modification request: ${input.modification?.trim() || "none"}`,
    },
  ]);

  const steps = (tutorial.steps ?? []).slice(0, 9);
  const images = await Promise.all(
    steps.map((s, i) =>
      i < 6
        ? aiIllustration(
            `Clean, bright instructional craft illustration for a DIY upcycling video tutorial. Step ${i + 1} of making "${tutorial.title || input.ideaTitle}": ${s.visual || s.instruction}. Warm eco colour palette, soft cream background, hands shown working, no text or watermark, 16:9.`,
          )
        : Promise.resolve(null),
    ),
  );

  return {
    ...tutorial,
    steps: steps.map((s, i) => ({
      ...s,
      seconds: clamp(s.seconds ?? 20, 8, 45),
      image: images[i] ?? null,
    })),
    materials: tutorial.materials ?? [],
    tools: tutorial.tools ?? [],
    safety: tutorial.safety ?? [],
    scores: {
      creativity: clamp(tutorial.scores?.creativity ?? 7, 1, 10),
      usefulness: clamp(tutorial.scores?.usefulness ?? 7, 1, 10),
      wasteReuse: clamp(tutorial.scores?.wasteReuse ?? 7, 1, 10),
      difficulty: tutorial.scores?.difficulty ?? "Easy",
      estMinutes: clamp(tutorial.scores?.estMinutes ?? 40, 5, 600),
    },
    ecoPoints: clamp(tutorial.ecoPoints ?? 100, 50, 200),
  };
}

export async function verifyProofPhoto(input: {
  imageDataUrl: string;
  ideaTitle: string;
  tutorialOverview: string;
}): Promise<Verification> {
  const v = await aiJson<Verification>(VERIFY_SYSTEM, [
    {
      type: "text",
      text: `Claimed project: ${input.ideaTitle}\nProject description: ${input.tutorialOverview}\nAssess the attached proof photo.`,
    },
    { type: "image_url", image_url: { url: input.imageDataUrl } },
  ]);
  return {
    authentic: Boolean(v.authentic),
    confidence: Math.max(0, Math.min(1, Number(v.confidence) || 0)),
    matchesProject: v.matchesProject !== false,
    reasons: v.reasons ?? [],
    craftQuality: clamp(v.craftQuality ?? 5, 1, 10),
    wasteReuseObserved: clamp(v.wasteReuseObserved ?? 5, 1, 10),
    verdict: v.verdict ?? "",
  };
}

/** Eco points: 50-200, from creativity, usefulness, waste reuse, effort and craft quality. */
export function computeEcoPoints(
  scores: { creativity: number; usefulness: number; wasteReuse: number; difficulty: string; estMinutes: number },
  verification: Verification,
): number {
  const difficultyBonus = scores.difficulty === "Hard" ? 1.5 : scores.difficulty === "Medium" ? 1 : 0.5;
  const timeBonus = Math.min(scores.estMinutes / 60, 2);
  const base =
    scores.creativity * 0.9 +
    scores.usefulness * 0.9 +
    scores.wasteReuse * 1.1 +
    verification.craftQuality * 0.8 +
    verification.wasteReuseObserved * 0.6 +
    difficultyBonus * 3 +
    timeBonus * 3;
  const scaled = 50 + (base / 52) * 150;
  return clamp(scaled * (0.7 + 0.3 * verification.confidence), 50, 200);
}
