import OpenAI from "openai";

const DEFAULT_MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

let client: OpenAI | null = null;

export function getOpenAI(): OpenAI {
  if (!client) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is not configured");
    }
    client = new OpenAI({ apiKey });
  }
  return client;
}

export function getDefaultModel(): string {
  return DEFAULT_MODEL;
}

export async function createChatCompletion(options: {
  messages: OpenAI.Chat.ChatCompletionMessageParam[];
  model?: string;
  json?: boolean;
  temperature?: number;
}): Promise<string> {
  const openai = getOpenAI();
  const response = await openai.chat.completions.create({
    model: options.model ?? DEFAULT_MODEL,
    messages: options.messages,
    temperature: options.temperature ?? 0.2,
    ...(options.json ? { response_format: { type: "json_object" as const } } : {}),
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response from OpenAI");
  }
  return content;
}

export async function createVisionCompletion(options: {
  prompt: string;
  base64Image: string;
  mimeType?: string;
  model?: string;
}): Promise<string> {
  const openai = getOpenAI();
  const mime = options.mimeType ?? "image/jpeg";
  const response = await openai.chat.completions.create({
    model: options.model ?? DEFAULT_MODEL,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: options.prompt },
          {
            type: "image_url",
            image_url: { url: `data:${mime};base64,${options.base64Image}` },
          },
        ],
      },
    ],
    temperature: 0.1,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response from OpenAI vision");
  }
  return content;
}

export function parseJsonResponse<T>(content: string): T {
  try {
    return JSON.parse(content) as T;
  } catch {
    throw new Error("Failed to parse AI response as JSON");
  }
}
