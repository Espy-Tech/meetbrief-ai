
import OpenAI from "openai";
import { z } from "zod";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(request: Request): boolean {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const entry = rateLimitStore.get(ip);

  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }

  entry.count += 1;
  return false;
}

const requestSchema = z.object({
  transcript: z.string().trim()
    .min(1, "Veuillez saisir le texte de la réunion.")
    .max(30_000, "La transcription est trop longue (30 000 caractères maximum)."),
});

const resultSchema = z.object({
  summary: z.string().min(1),
  tasks: z.array(z.object({
    description: z.string().min(1),
    assignee: z.string().nullable(),
    dueDate: z.string().nullable(),
  })),
});

const outputSchema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "tasks"],
  properties: {
    summary: { type: "string" },
    tasks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["description", "assignee", "dueDate"],
        properties: {
          description: { type: "string" },
          assignee: { type: ["string", "null"] },
          dueDate: { type: ["string", "null"] },
        },
      },
    },
  },
} as const;

export async function POST(request: Request) {
  if (isRateLimited(request)) {
    return NextResponse.json(
      { error: "Trop de demandes. Veuillez patienter avant de réessayer." },
      {
        status: 429,
        headers: { "Retry-After": String(RATE_LIMIT_WINDOW_MS / 1000) },
      }
    );
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 64_000) {
    return NextResponse.json(
      { error: "La requête est trop volumineuse." },
      { status: 413 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "La requête reçue est invalide." },
      { status: 400 }
    );
  }

  const parsedRequest = requestSchema.safeParse(body);

  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error: parsedRequest.error.issues[0]?.message
          ?? "Le texte fourni est invalide.",
      },
      { status: 400 }
    );
  }

  if (!process.env.GROQ_API_KEY) {
    console.error("GROQ_API_KEY is missing.");

    return NextResponse.json(
      { error: "Le service IA n'est pas configuré. Veuillez réessayer plus tard." },
      { status: 503 }
    );
  }

  try {
    const groq = new OpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: "https://api.groq.com/openai/v1",
      timeout: 20_000,
      maxRetries: 1,
    });

    const response = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: [
            "Tu es un assistant spécialisé dans les comptes rendus de réunion.",
            "Analyse uniquement les informations présentes dans la transcription.",
            "Rédige le résumé dans la langue de la transcription.",
            "Extrais les actions concrètes réellement décidées ou attribuées.",
            "N'invente jamais un responsable, une tâche, une date ou une échéance.",
            "Le champ assignee doit être null si aucun responsable n'est explicitement nommé.",
            "Le champ dueDate doit être null si aucune échéance propre à cette tâche n'est explicitement indiquée.",
            "Ne transforme pas une date générale de livraison du projet en échéance individuelle d'une tâche.",
            "Si aucune tâche n'a été discutée, retourne un tableau tasks vide.",
            "Le résumé doit être concis et fidèle à la réunion.",
            "Détecte automatiquement la langue de la transcription.",
            "Rédige absolument tout le résultat dans la même langue que la transcription.",
            "Ne mélange jamais plusieurs langues dans le résumé et les tâches.",
            "Les noms des personnes doivent rester exactement tels qu'ils apparaissent dans la transcription.",
            "Ne considère pas les annonces de réunions futures comme des tâches à réaliser.",
            "Une date de prochaine réunion, un rendez-vous ou une réunion de suivi ne constitue pas une tâche.",
            "N'extrais une tâche que lorsqu'une action concrète à effectuer est clairement discutée ou décidée.",
            "Les informations générales, les constats, les résultats et les intentions vagues ne sont pas des tâches.",
            "Si aucune action concrète n'est identifiée, retourne obligatoirement tasks: [].",
          ].join(" "),
        },
        {
          role: "user",
          content: parsedRequest.data.transcript,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "meeting_summary",
          strict: true,
          schema: outputSchema,
        },
      },
      temperature: 0.2,
    });

    const content = response.choices[0]?.message?.content;

    if (!content) {
      throw new Error("Groq returned an empty response.");
    }

    let generatedData: unknown;

    try {
      generatedData = JSON.parse(content);
    } catch {
      console.error("Groq returned invalid JSON.");

      return NextResponse.json(
        { error: "Le résultat généré est invalide. Veuillez réessayer." },
        { status: 502 }
      );
    }

    const result = resultSchema.safeParse(generatedData);

    if (!result.success) {
      console.error("Model output validation failed:", result.error.issues);

      return NextResponse.json(
        { error: "Le résultat généré est incomplet. Veuillez réessayer." },
        { status: 502 }
      );
    }

    return NextResponse.json(result.data);

  } catch (error) {
    console.error("Meeting summarization failed:", error);

    return NextResponse.json(
      {
        error: "Impossible d'analyser cette réunion pour le moment. Vérifiez votre connexion et réessayez.",
      },
      { status: 500 }
    );
  }
}
