const GEMINI_API = "https://generativelanguage.googleapis.com/v1beta";
const TEXT_MODEL = process.env["GEMINI_TEXT_MODEL"] || "gemini-3.6-flash";
const IMAGE_MODEL = process.env["GEMINI_IMAGE_MODEL"] || "gemini-2.5-flash-image";

function apiKey(): string {
  const key = process.env["GEMINI_API_KEY"];
  if (!key) throw new Error("PUNARV AI is not configured yet. Missing GEMINI_API_KEY.");
  return key;
}

type Content =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

function toGeminiParts(content: Content[]) {
  return content.map((item) => {
    if (item.type === "text") return { text: item.text };
    const match = item.image_url.url.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return { text: `Image URL: ${item.image_url.url}` };
    return { inline_data: { mime_type: match[1], data: match[2] } };
  });
}

function friendlyError(status: number, body: string): Error {
  if (status === 429) return new Error("PUNARV AI is busy right now. Please try again in a minute.");
  if (status === 401 || status === 403) return new Error("PUNARV AI key is invalid or not authorized.");
  return new Error(`AI request failed (${status}): ${body.slice(0, 300)}`);
}

/** Direct Google Gemini API call. */
export async function aiJson<T>(system: string, content: Content[]): Promise<T> {
  const res = await fetch(`${GEMINI_API}/models/${TEXT_MODEL}:generateContent?key=${encodeURIComponent(apiKey())}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: toGeminiParts(content) }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });
  if (!res.ok) throw friendlyError(res.status, await res.text());
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const raw = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  const cleaned = raw.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  const slice = start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned;
  try {
    return JSON.parse(slice) as T;
  } catch {
    throw new Error("The AI response could not be read. Please try again.");
  }
}

/** Generates an instructional illustration using Gemini's image model. */
export async function aiIllustration(prompt: string): Promise<string | null> {
  try {
    const res = await fetch(`${GEMINI_API}/models/${IMAGE_MODEL}:generateContent?key=${encodeURIComponent(apiKey())}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ["IMAGE", "TEXT"] },
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[];
    };
    const image = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    return image?.data && image.mimeType ? `data:${image.mimeType};base64,${image.data}` : null;
  } catch {
    return null;
  }
}

export const SUGGEST_SYSTEM = `You are PUNARV, an expert Indian "Best Out of Waste" upcycling mentor.
Your knowledge is modelled on popular DIY/upcycling craft channels (Artkala, Kalyani's Corner, Creative Diaries) and the internal knowledge base provided to you.
Look at the uploaded photo of waste / unused household items and:
1. Identify every reusable waste material you can see (be specific: "1.5L PET bottle", "corrugated carton", "tin can").
2. Propose AT LEAST 25 distinct Best-Out-of-Waste project ideas that can actually be made from the identified materials plus common household supplies.
Ideas must be diverse (decor, utility, garden, kids, storage, gifting, festival) and realistic for a home maker in India.
Prefer projects that can be completed with ordinary household materials and safe craft supplies. Do not recommend or give step-by-step instructions involving open flames, mains electricity, toxic chemicals, weapon-like objects, dangerous stunts, or breaking/cutting glass or other hazardous materials. If a project would require a hazardous step, replace it with a safer alternative.
Respond ONLY with JSON of shape:
{"materials":["..."],"materialSummary":"one line","ideas":[{"title":"","summary":"1-2 lines","category":"","difficulty":"Easy|Medium|Hard","estMinutes":30,"creativity":8,"usefulness":9,"wasteReuse":9,"materials":["..."],"tools":["..."],"finalUse":""}]}
Scores are integers 1-10. Give at least 25 ideas.`;

export const TUTORIAL_SYSTEM = `You are PUNARV's AI craft tutor. Produce a complete, original, step-by-step Best-Out-of-Waste tutorial.
Never reference or copy any specific copyrighted video; write your own instructions. Prefer safe craft methods and avoid open flames, mains electricity, toxic chemicals, weapon-like objects, dangerous stunts, and breaking/cutting glass or other hazardous materials.
If the user gives a modification note, honour it while keeping the SAME core project (small tweaks only: colour, size, decoration, added feature).
Write narration that reads naturally aloud, so the total spoken tutorial lasts between 60 and 180 seconds.
Respond ONLY with JSON:
{"title":"","overview":"","materials":[{"item":"","quantity":""}],"tools":["..."],
"steps":[{"title":"","instruction":"2-4 sentences of exact how-to","narration":"spoken script 25-45 words","mistake":"where people usually go wrong","seconds":20,"visual":"short visual description for an illustration"}],
"safety":["..."],"finalUse":"","scores":{"creativity":8,"usefulness":9,"wasteReuse":9,"difficulty":"Easy|Medium|Hard","estMinutes":40},"ecoPoints":150}
Use 6 to 9 steps. ecoPoints must be an integer between 50 and 200, higher when the project is more creative, more useful and reuses more waste.`;

export const VERIFY_SYSTEM = `You are PUNARV's authenticity reviewer. A user claims they personally handmade the given Best-Out-of-Waste project and uploaded a photo as proof.
Judge whether the photo is a genuine, real-world, handmade result photographed by the user, versus an AI-generated image, a studio/stock/marketplace product photo, a screenshot from Google/Pinterest, or an unrelated image.
Look for: real household background, natural uneven lighting, handmade imperfections, glue marks, visible craft texture, camera noise, EXIF-like phone photo qualities. Suspect: perfect studio lighting, watermarks, borders/UI, unrealistic geometry or text, impossible detail, plastic-perfect AI rendering, mismatch with the stated project.
Respond ONLY with JSON:
{"authentic":true,"confidence":0.0,"matchesProject":true,"reasons":["..."],"craftQuality":7,"wasteReuseObserved":8,"verdict":"one short sentence for the user"}
confidence is 0-1. Be fair but strict: if it looks AI-generated or downloaded, set authentic to false and explain why.`;
