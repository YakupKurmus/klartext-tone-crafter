import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy, Loader2, Mic, MicOff, Mail, MessageCircle, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { reformulate, type Variant } from "@/lib/reformulate.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Text- & E-Mail-Assistent – Texte neu formulieren" },
      { name: "description", content: "Nachrichten und E-Mails mit KI in drei Varianten neu formulieren – mit Anrede, Du/Sie, Tonfall und Emojis." },
      { property: "og:title", content: "Text- & E-Mail-Assistent" },
      { property: "og:description", content: "Nachrichten und E-Mails in drei Varianten neu formulieren." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const TONES = ["Kurz & Prägnant", "Ausführlich / Lang", "Formell / Höflich", "Persönlich", "Liebevoll", "Amtlich / Behörde"];
type Mode = "email" | "message";

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { v: T; l: React.ReactNode }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex shrink-0 rounded-full border border-border bg-card p-1">
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={value === o.v} onClick={() => onChange(o.v)}
          className={cn("flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors",
            value === o.v ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
          {o.l}
        </button>
      ))}
    </div>
  );
}

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      toast.success("Kopiert!");
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 1800);
    } catch {
      toast.error("Kopieren nicht möglich");
    }
  };
  return { copied, copy };
}

function CopyBtn({ id, text, label, copied, copy, solid, icon }: { id: string; text: string; label?: string; copied: string | null; copy: (id: string, t: string) => void; solid?: boolean; icon?: boolean }) {
  const done = copied === id;
  const Icon = done ? Check : Copy;
  if (icon)
    return (
      <button type="button" aria-label={label} onClick={() => copy(id, text)} disabled={!text}
        className={cn("grid size-11 shrink-0 place-items-center rounded-full transition-all disabled:opacity-40", done ? "bg-accent text-accent-foreground scale-110" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
        <Icon className="size-4" />
      </button>
    );
  return (
    <button type="button" onClick={() => copy(id, text)} disabled={!text}
      className={cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-all disabled:opacity-40",
        solid ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border border-border bg-card hover:bg-muted",
        done && (solid ? "bg-success" : "border-success text-success"))}>
      <Icon className={cn("size-4", done && "animate-in zoom-in")} />
      {done ? "Kopiert!" : label}
    </button>
  );
}

const field = "w-full rounded-full border border-input bg-card px-4 min-h-11 text-base sm:text-sm outline-none focus:ring-2 focus:ring-ring/40";
const lbl = "mb-1.5 block text-xs font-medium text-muted-foreground";

function useDictation(onText: (t: string) => void) {
  const [listening, setListening] = useState(false);
  const recRef = useRef<any>(null);
  const toggle = () => {
    if (listening) { recRef.current?.stop(); return; }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { toast.error("Diktieren wird von diesem Browser nicht unterstützt. Tipp: Chrome, Edge oder Safari nutzen."); return; }
    const rec = new SR();
    rec.lang = "de-DE"; rec.continuous = true; rec.interimResults = false;
    rec.onresult = (e: any) => {
      let t = "";
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript;
      if (t) onText(t.trim());
    };
    rec.onerror = (e: any) => { if (e.error === "not-allowed") toast.error("Bitte Mikrofonzugriff erlauben."); };
    rec.onend = () => setListening(false);
    recRef.current = rec; rec.start(); setListening(true);
  };
  return { listening, toggle };
}

function Index() {
  const [mode, setMode] = useState<Mode>("email");
  const [email, setEmail] = useState("");
  const [salutation, setSalutation] = useState<"Frau" | "Herr" | "Neutral">("Frau");
  const [name, setName] = useState("");
  const [form, setForm] = useState<"du" | "sie">("sie");
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [tones, setTones] = useState<string[]>(["Formell / Höflich"]);
  const [emojis, setEmojis] = useState(false);
  const [loading, setLoading] = useState(false);
  const [variants, setVariants] = useState<Variant[] | null>(null);
  const [active, setActive] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const { copied, copy } = useCopy();
  const run = useServerFn(reformulate);
  const isEmail = mode === "email";
  const dict = useDictation((t) => setText((p) => (p && !p.endsWith(" ") && !p.endsWith("\n") ? p + " " : p) + t));

  const switchMode = (m: Mode) => {
    setMode(m);
    setVariants(null);
    setError(null);
    if (m === "message") setForm("du");
    else setForm("sie");
  };

  const generate = async () => {
    if (!text.trim()) {
      toast.error("Bitte zuerst einen Text eingeben.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const r = await run({ data: { mode, text, subject: isEmail ? subject : undefined, salutation, name: isEmail ? name : undefined, form, tones, emojis } });
      if ("error" in r) setError(r.error);
      else {
        setVariants(r.variants);
        setActive(0);
        if (typeof window !== "undefined" && window.innerWidth < 1024)
          setTimeout(() => document.getElementById("ergebnis")?.scrollIntoView({ behavior: "smooth" }), 50);
      }
    } catch {
      setError("Verbindung fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setLoading(false);
    }
  };

  const v = variants?.[active];
  const recipient = email.trim();
  const all = v ? [isEmail && recipient && `An: ${recipient}`, isEmail && v.subject && `Betreff: ${v.subject}`, v.body].filter(Boolean).join("\n\n") : "";

  return (
    <div className="min-h-screen bg-background pb-28 lg:pb-8">
      <header className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 sm:px-7">
        <h1 className="truncate font-display text-lg font-semibold sm:text-2xl">Text- & E-Mail-Assistent</h1>
        <Segmented label="Modus" value={mode} onChange={switchMode}
          options={[{ v: "email", l: <><Mail className="size-4" /><span>E-Mail</span></> }, { v: "message", l: <><MessageCircle className="size-4" /><span>Nachricht</span></> }]} />
      </header>

      <main className="mx-auto grid max-w-7xl gap-4 px-3 sm:px-7 lg:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
          {isEmail && (
            <>
              <div>
                <label htmlFor="email" className={lbl}>Empfänger E-Mail</label>
                <input id="email" type="email" inputMode="email" autoComplete="email" placeholder="name@beispiel.de" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
              </div>
              <div>
                <span className={lbl}>Anrede & Name</span>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Segmented label="Anrede" value={salutation} onChange={setSalutation} options={[{ v: "Frau", l: "Frau" }, { v: "Herr", l: "Herr" }, { v: "Neutral", l: "Neutral" }]} />
                  <input aria-label="Nachname" placeholder="Müller" value={name} onChange={(e) => setName(e.target.value)} disabled={salutation === "Neutral"} className={cn(field, "min-w-0 flex-1 disabled:opacity-50")} />
                </div>
              </div>
            </>
          )}
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">Ansprache</span>
            <Segmented label="Ansprache" value={form} onChange={setForm} options={[{ v: "du", l: "Du" }, { v: "sie", l: "Sie" }]} />
          </div>
          {isEmail && (
            <div>
              <label htmlFor="subject" className={lbl}>Betreff (oder Thema für KI)</label>
              <input id="subject" placeholder="Leer lassen für KI-Vorschlag" value={subject} onChange={(e) => setSubject(e.target.value)} className={field} />
            </div>
          )}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="text" className="text-xs font-medium text-muted-foreground">{isEmail ? "Inhalt / Stichpunkte" : "Deine Nachricht"}</label>
              {text && (
                <button type="button" onClick={() => { setText(""); setVariants(null); }} className="-my-2 inline-flex min-h-11 items-center gap-1 px-2 text-xs text-muted-foreground hover:text-destructive">
                  <Trash2 className="size-3.5" /> Eingabe leeren
                </button>
              )}
            </div>
            <textarea id="text" value={text} onChange={(e) => setText(e.target.value.slice(0, 5000))} rows={isEmail ? 6 : 8}
              placeholder={isEmail ? "z. B. Termin nächste Woche verschieben, Unterlagen nachreichen…" : "Schreib einfach drauflos – die KI formuliert es schön."}
              className="w-full resize-y rounded-2xl border border-input bg-card p-4 text-base outline-none focus:ring-2 focus:ring-ring/40 sm:text-sm" />
            <div className="mt-1 flex items-center justify-between gap-2">
              <button type="button" onClick={dict.toggle} aria-pressed={dict.listening}
                className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors", dict.listening ? "animate-pulse border-destructive bg-destructive text-destructive-foreground" : "border-border bg-card hover:bg-muted")}>
                {dict.listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                {dict.listening ? "Diktat beenden" : "Diktieren"}
              </button>
              <p className="text-xs text-muted-foreground">{text.length} / 5000 Zeichen</p>
            </div>
          </div>
          <div>
            <span className={lbl}>Tonalität</span>
            <div className="flex flex-wrap gap-2">
              {TONES.map((t) => {
                const on = tones.includes(t);
                return (
                  <button key={t} type="button" aria-pressed={on} onClick={() => setTones(on ? tones.filter((x) => x !== t) : [...tones, t])}
                    className={cn("min-h-11 rounded-full border px-4 text-sm transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted")}>
                    {t}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="flex min-h-11 items-center justify-between gap-3">
            <span className="text-sm font-medium">Emojis hinzufügen</span>
            <Switch checked={emojis} onCheckedChange={setEmojis} aria-label="Emojis hinzufügen" />
          </label>
          <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background/95 p-3 backdrop-blur lg:static lg:mt-auto lg:border-0 lg:bg-transparent lg:p-0">
            <button type="button" onClick={generate} disabled={loading}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-medium text-primary-foreground shadow-md transition hover:bg-primary/90 disabled:opacity-70">
              {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {loading ? "Formuliere…" : isEmail ? "3 E-Mail-Varianten erstellen" : "3 Nachrichten-Varianten erstellen"}
            </button>
          </div>
        </section>

        <section id="ergebnis" className="flex min-h-[420px] scroll-mt-4 flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <div role="tablist" className="grid grid-cols-3 rounded-full border border-border p-1 sm:inline-grid sm:self-start">
            {[0, 1, 2].map((i) => (
              <button key={i} role="tab" aria-selected={active === i} disabled={!variants} onClick={() => setActive(i)}
                className={cn("min-h-10 rounded-full px-4 text-sm font-medium transition-colors disabled:opacity-50", active === i && variants ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
                Variante {i + 1}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex flex-1 flex-col gap-3 pt-2" aria-live="polite">
              {[80, 95, 70, 88, 60].map((w, i) => <div key={i} className="h-3 animate-pulse rounded-full bg-muted" style={{ width: `${w}%` }} />)}
              <p className="mt-2 text-sm text-muted-foreground">Drei Varianten werden formuliert…</p>
            </div>
          ) : error ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm text-destructive">{error}</p>
              <button onClick={generate} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm hover:bg-muted"><RotateCcw className="size-4" />Erneut versuchen</button>
            </div>
          ) : !v ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center text-muted-foreground">
              <Sparkles className="size-8 text-primary/60" />
              <p className="font-display text-lg text-foreground">Noch keine Varianten</p>
              <p className="max-w-xs text-sm">Gib links deinen Text ein, wähle Tonfall und Ansprache – hier erscheinen dann drei Vorschläge.</p>
            </div>
          ) : isEmail ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <CopyBtn id="r" text={recipient} label="Empfänger kopieren" copied={copied} copy={copy} />
                <CopyBtn id="s" text={v.subject} label="Betreff kopieren" copied={copied} copy={copy} />
                <CopyBtn id="b" text={v.body} label="Nachricht kopieren" copied={copied} copy={copy} />
                <div className="w-full sm:ml-auto sm:w-auto"><CopyBtn id="a" text={all} label="Alles kopieren" solid copied={copied} copy={copy} /></div>
              </div>
              <div className="rounded-2xl border border-border p-4">
                <div className="flex items-center justify-between"><span className="text-xs font-medium text-muted-foreground">Betreff</span><CopyBtn icon id="s2" text={v.subject} label="Betreff kopieren" copied={copied} copy={copy} /></div>
                <p className="font-medium">{v.subject}</p>
              </div>
              <div className="flex-1 rounded-2xl border border-border p-4">
                <div className="flex items-center justify-between"><span className="text-xs font-medium text-muted-foreground">Nachricht</span><CopyBtn icon id="b2" text={v.body} label="Nachricht kopieren" copied={copied} copy={copy} /></div>
                <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{v.body}</p>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-2xl rounded-bl-sm bg-accent p-4 text-accent-foreground">
                <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{v.body}</p>
                <div className="mt-2 flex items-center justify-between text-xs opacity-80">
                  <span>{v.body.length} Zeichen</span>
                  <CopyBtn icon id="m2" text={v.body} label="Nachricht kopieren" copied={copied} copy={copy} />
                </div>
              </div>
              <CopyBtn id="m" text={v.body} label="Nachricht kopieren" solid copied={copied} copy={copy} />
            </>
          )}
        </section>
      </main>
    </div>
  );
}
