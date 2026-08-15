import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import {
  buildTutorial,
  computeEcoPoints,
  knowledgeBaseDigest,
  suggestIdeasFromPhoto,
  verifyProofPhoto,
} from "./punarv.server";

const imageSchema = z
  .string()
  .min(50)
  .max(12_000_000, "Image is too large. Please upload a smaller photo.")
  .refine((v) => /^data:image\/[a-z0-9.+-]+;base64,/.test(v), "Please upload a valid image");

export const suggestIdeas = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ image: imageSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const kb = await knowledgeBaseDigest(context.supabase as never);
    return await suggestIdeasFromPhoto(data.image, kb);
  });

export const startProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        ideaTitle: z.string().min(2),
        ideaSummary: z.string().default(""),
        materials: z.array(z.string()).default([]),
        modification: z.string().max(600).optional(),
        idea: z.record(z.any()).default({}),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const kb = await knowledgeBaseDigest(context.supabase as never);
    const tutorial = await buildTutorial({
      ideaTitle: data.ideaTitle,
      ideaSummary: data.ideaSummary,
      materials: data.materials,
      ...(data.modification ? { modification: data.modification } : {}),
      kb,
    });

    // Persist without the heavy illustration data URLs.
    const stored = {
      ...tutorial,
      steps: tutorial.steps.map(({ image: _image, ...rest }) => rest),
    };

    const { data: row, error } = await context.supabase
      .from("user_projects")
      .insert({
        user_id: context.userId,
        idea_title: tutorial.title || data.ideaTitle,
        idea: data.idea as never,
        detected_materials: data.materials,
        modification: data.modification ?? null,
        tutorial: stored as never,
        status: "in_progress",
      })
      .select("id")
      .single();

    if (error) throw new Error(error.message);
    return { projectId: row.id as string, tutorial };
  });

export const verifyAndAward = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ projectId: z.string().uuid(), image: imageSchema, proofPath: z.string().optional() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: project, error } = await context.supabase
      .from("user_projects")
      .select("id, idea_title, tutorial, status, points_awarded")
      .eq("id", data.projectId)
      .single();
    if (error || !project) throw new Error("Project not found");
    if (project.status === "completed") {
      return { alreadyClaimed: true, points: project.points_awarded, verification: null };
    }

    const tutorial = (project.tutorial ?? {}) as {
      overview?: string;
      scores?: { creativity: number; usefulness: number; wasteReuse: number; difficulty: string; estMinutes: number };
    };

    const verification = await verifyProofPhoto({
      imageDataUrl: data.image,
      ideaTitle: project.idea_title as string,
      tutorialOverview: tutorial.overview ?? "",
    });

    const genuine = verification.authentic && verification.matchesProject && verification.confidence >= 0.5;
    const points = genuine
      ? computeEcoPoints(
          tutorial.scores ?? { creativity: 7, usefulness: 7, wasteReuse: 7, difficulty: "Easy", estMinutes: 40 },
          verification,
        )
      : 0;

    await context.supabase
      .from("user_projects")
      .update({
        verification: verification as never,
        proof_path: data.proofPath ?? null,
        status: genuine ? "completed" : "rejected",
        points_awarded: points,
        completed_at: genuine ? new Date().toISOString() : null,
      })
      .eq("id", data.projectId);

    if (genuine && points > 0) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("eco_points")
        .eq("id", context.userId)
        .single();
      await supabaseAdmin
        .from("profiles")
        .update({ eco_points: (profile?.eco_points ?? 0) + points })
        .eq("id", context.userId);
      await supabaseAdmin.from("eco_transactions").insert({
        user_id: context.userId,
        delta: points,
        reason: `Completed: ${project.idea_title}`,
      });
    }

    return { alreadyClaimed: false, genuine, points, verification };
  });
