
import OpenAI from "openai";
import { z } from "zod";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const requestSchema = z.object({
  transcript: z.string().trim()
    .min(1, "Veuillez saisir le texte de la réunion.")
    .max(30_000, "La transcription est trop longue (30 000 caractères maximum)."),
  language: z.enum(["ru", "en", "fr"]).default("ru"),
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

const languageNames = { ru: "russe", en: "anglais", fr: "français" } as const;

export async function POST(request: Request) {
  // Vérifier que la requête reçue est un JSON valide.
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "La requête reçue est invalide." },
      { status: 400 }
    );
  }

  // Vérifier la transcription.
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

  // Vérifier que la configuration OpenRouter existe.
  if (!process.env.OPENROUTER_API_KEY) {
    console.error("OPENROUTER_API_KEY is missing.");

    return NextResponse.json(
      { error: "Le service IA n'est pas configuré. Veuillez réessayer plus tard." },
      { status: 503 }
    );
  }

  try {
    const client = new OpenAI({
      apiKey: process.env.OPENROUTER_API_KEY,
      baseURL: "https://openrouter.ai/api/v1",
    });

    const response = await client.chat.completions.create({
      model: process.env.OPENROUTER_MODEL || "openrouter/free",
      messages: [
        {
          role: "system",
          content: [
            "Tu es un assistant spécialisé dans les comptes rendus de réunion.",
            "Analyse uniquement les informations présentes dans la transcription.",
            `Rédige le résumé et toutes les tâches en ${languageNames[parsedRequest.data.language]}.`,
            "Extrais les actions concrètes réellement décidées ou attribuées.",
            "N'invente jamais un responsable, une tâche, une date ou une échéance.",
            "Le champ assignee doit être null si aucun responsable n'est explicitement nommé.",
            "Le champ dueDate doit être null si aucune échéance propre à cette tâche n'est explicitement indiquée.",
            "Ne transforme pas une date générale de livraison du projet en échéance individuelle d'une tâche.",
            "Si aucune tâche n'a été discutée, retourne un tableau tasks vide.",
            "Le résumé doit être concis et fidèle à la réunion.",
            "Réponds uniquement avec un JSON valide conforme au schéma demandé.",
          ].join("\n"),
        },
        {
          role: "user",
          content: `Voici la transcription à analyser :\n\n${parsedRequest.data.transcript}`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "meeting_analysis",
          strict: true,
          schema: outputSchema,
        },
      },
    });

    const responseText = response.choices[0]?.message?.content;

    if (!responseText) {
      throw new Error("OpenRouter returned an empty response.");
    }

    // Vérifier que le JSON généré respecte notre structure.
    let generatedData: unknown;

    try {
      generatedData = JSON.parse(responseText);
    } catch {
      console.error("OpenRouter returned invalid JSON.");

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

    if (error instanceof OpenAI.APIError && error.status === 429) {
      return NextResponse.json(
        {
          error: "Le modèle gratuit est temporairement saturé. Attendez quelques secondes ou choisissez un autre modèle gratuit, puis réessayez.",
        },
        { status: 429, headers: { "Retry-After": "5" } }
      );
    }

    return NextResponse.json(
      {
        error: "Impossible d'analyser cette réunion pour le moment. Vérifiez votre connexion et réessayez.",
      },
      { status: 500 }
    );
  }
}
