# MeetBrief AI

A fullstack web application that transforms meeting transcripts into concise summaries and actionable task lists, including assignees and deadlines only when they are explicitly mentioned.

## Features

- Meeting transcript input and validation (1 to 30,000 characters).
- Preloaded example transcript.
- Loading indicator and transcript preservation when an error occurs.
- AI-generated summaries and tasks using OpenRouter with a configurable model.
- Optional assignees and deadlines (`null` when not explicitly mentioned).
- Clear message when no tasks are identified.
- Server-side validation using Zod and Structured Outputs.
- API key securely stored on the server.

## Requirements

- Node.js 20.9 or later.
- npm.
- An OpenRouter API key. A free model can be used for local testing.

## Local Installation

1. Clone the repository or extract the project archive.

2. Install the dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

4. Add your API key to `.env.local`:

   ```env
   OPENROUTER_API_KEY=sk-or-v1-...
   OPENROUTER_MODEL=openrouter/free
   ```

   The model is configurable. For free testing, use `openrouter/free` or an OpenRouter model whose identifier ends with `:free`.

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

- `npm run dev` — Start the development server.
- `npm run build` — Build the application for production.
- `npm run start` — Start the production server after building.
- `npm run lint` — Run ESLint checks.

## Architecture

```text
Browser
   |
   | POST /api/summarize { transcript }
   v
Next.js Route Handler (Server)
   |
   |-- Input validation with Zod
   |-- Strict task extraction instructions
   |-- OpenRouter API request (OpenAI-compatible API)
   |-- Structured Outputs (JSON Schema)
   |-- Output validation with Zod
   v
JSON Response { summary, tasks[] }
   |
   v
User Interface: Summary + Tasks
```

### API Contract

**Endpoint:** `POST /api/summarize`

Request body:

```json
{
  "transcript": "..."
}
```

Successful response:

```json
{
  "summary": "The first version should be released on Friday.",
  "tasks": [
    {
      "description": "Prepare the mockup",
      "assignee": "Anya",
      "dueDate": null
    }
  ]
}
```

The `assignee` and `dueDate` fields are set to `null` when the corresponding information is not explicitly mentioned in the transcript.

A general project release date must not automatically be interpreted as an individual task deadline.

## Deployment on Vercel

1. Push the project to GitHub.
2. Import the repository into [Vercel](https://vercel.com/new).
3. In the Vercel project settings, add the following environment variables:
   - `OPENROUTER_API_KEY`
   - `OPENROUTER_MODEL`
4. Deploy the application.
5. Test the deployed application with a regular transcript, an empty input, and a transcript containing no actionable tasks.

Never commit `.env.local` or expose the API key through a `NEXT_PUBLIC_*` environment variable.

## Recommended Manual Tests

1. **Empty input or whitespace only:** A validation message should appear, and no server request should be sent.
2. **Example transcript:** The application should generate and display a summary and a task list.
3. **Global deadline:** For the transcript "The first version will be released on Friday. Léa will prepare the logo.", Friday must not be assigned as Léa's individual task deadline.
4. **No actionable tasks:** For the transcript "We discussed the budget and the timeline, without assigning any actions.", the application should return an empty task list and display a clear message.
5. **Missing or invalid API key:** An understandable error message should appear, and the original transcript should remain available.
6. **Network error:** An error message should appear, and the user should be able to retry without entering the transcript again.

## Technical Decisions

- **Next.js App Router:** Combines the frontend and backend API endpoint in a single project, making development and deployment simpler.
- **TypeScript:** Provides explicit data types and helps catch errors during development.
- **OpenRouter:** Provides an OpenAI-compatible API with configurable models and free options for testing.
- **Structured Outputs:** Uses JSON Schema to enforce a consistent response structure.
- **Zod:** Validates both incoming requests and AI-generated responses on the server.
- **Custom CSS:** Provides a lightweight, responsive interface without relying on a heavy UI framework.

## Current Limitations

- No user authentication or persistent meeting history.
- No database.
- No rate limiting or per-user usage quotas.
- Output quality depends on the transcript and the selected AI model.
- Relative dates such as "Friday" are not converted into calendar dates.
- Errors are logged on the server, without an external monitoring service.

## Potential Improvements

- Add user authentication and meeting history.
- Implement rate limiting, usage quotas, and abuse protection.
- Add automated unit and end-to-end tests.
- Support PDF and Markdown exports, as well as meeting summary sharing.
- Improve language detection and support longer transcripts.
- Evaluate the application using an annotated transcript dataset to measure missed tasks and hallucinated information.
- Introduce a clear data retention, consent, and transcript deletion policy suitable for business customers.

## Privacy

The application does not intentionally store meeting transcripts in a database.

However, before using the application in production, the AI provider's data processing and retention policies should be reviewed. Users should be informed about how their data is processed, and an appropriate privacy policy should be established.