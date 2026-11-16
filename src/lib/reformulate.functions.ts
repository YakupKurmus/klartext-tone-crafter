import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  mode: z.enum(["email", "message"]),
  text: z.string().min(1).max(5000),
  subject: z.string().max(300).optional(),
  salutation: z.enum(["Frau", "Herr", "Neutral"]),
  name: z.string().max(100).optional(),
  form: z.enum(["du", "sie"]),
  tones: z.array(z.string()).max(6),
  emojis: z.boolean(),
});

export type Variant = { subject: string; body: string };

export const reformulate = createServerFn({ method: "POST" })
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data }): Promise<{ variants: Variant[] } | { error: string }> => {
    const { createOpenAI } = await import("@ai-sdk/openai");
    const { streamText } = await import("ai");
    const key = process.env['LOVABLE_API_KEY'];
    if (!key) return { error: "KI ist nicht konfiguriert." };
    const openai = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey: key,
      headers: { "Lovable-API-Key": key, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    });
    const anrede =
      data.salutation === "Neutral" || !data.name?.trim()
        ? data.form === "sie" ? "neutrale Anrede (z. B. 'Guten Tag,')" : "neutrale Anrede (z. B. 'Hallo,')"
        : data.form === "sie"
          ? `'Sehr geehrte${data.salutation === "Herr" ? "r" : ""} ${data.salutation} ${data.name}' bzw. passend zum Ton 'Liebe${data.salutation === "Herr" ? "r" : ""} ${data.salutation} ${data.name}' / 'Hallo ${data.salutation} ${data.name}'`
          : `Vorname/Name: 'Hallo ${data.name}' bzw. 'Liebe${data.salutation === "Herr" ? "r" : ""} ${data.name}'`;
    const system = `Du bist ein erstklassiger deutscher Texter. Formuliere den Text des Nutzers neu – inhaltlich treu, sprachlich korrekt.
Erzeuge GENAU 3 deutlich unterschiedliche Varianten (z. B. 1: nah am Original, 2: strukturierter/klarer, 3: freier/kreativer).
Modus: ${data.mode === "email" ? "E-Mail mit Anrede, Text und Grußformel" : "Kurznachricht (Chat/SMS), kein Betreff, keine förmliche Grußformel nötig"}.
Ansprache: konsequent "${data.form === "sie" ? "Sie (Sie/Ihnen/Ihr großgeschrieben)" : "du (du/dir/dein)"}" in allen Varianten.
${data.mode === "email" ? `Anrede-Zeile: ${anrede}. Betreff: ${data.subject?.trim() ? `basiert auf "${data.subject}", leicht variierbar` : "schlage einen passenden Betreff vor"}.` : ""}
Tonalität: ${data.tones.length ? data.tones.join(", ") : "natürlich, freundlich"}.
Emojis: ${data.emojis ? "füge passende Emojis sparsam ein" : "KEINE Emojis verwenden"}.
Antworte NUR mit JSON: {"variants":[{"subject":"...","body":"..."}, ...3]}. Bei Nachrichten subject = "". body mit \\n für Zeilenumbrüche.`;
    try {
      const result = streamText({
        model: openai.responses("openai/gpt-6-astra"),
        system,
        prompt: data.text,
        maxRetries: 0,
        providerOptions: {
          openai: { forceReasoning: true, reasoningEffort: "low", store: false },
        },
      });
      const text = await result.text;
      const m = text.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(m ? m[0] : text) as { variants: Variant[] };
      const variants = (parsed.variants || []).slice(0, 3).map((v) => ({
        subject: String(v.subject ?? ""),
        body: String(v.body ?? ""),
      }));
      if (variants.length === 0) return { error: "Keine Varianten erhalten. Bitte erneut versuchen." };
      return { variants };
    } catch (e: any) {
      const status = e?.statusCode ?? e?.status;
      if (status === 429) return { error: "Zu viele Anfragen – bitte kurz warten." };
      if (status === 402) return { error: "KI-Guthaben aufgebraucht. Bitte Guthaben aufladen." };
      console.error(e);
      return { error: "Die Umformulierung ist fehlgeschlagen. Bitte erneut versuchen." };
    }
  });
