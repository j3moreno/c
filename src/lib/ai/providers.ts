import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createMistral } from "@ai-sdk/mistral";

export function getAIProvider(
  provider: string,
  apiKey: string,
  baseUrl?: string | null
) {
  switch (provider) {
    case "openai":
      return createOpenAI({
        apiKey,
        ...(baseUrl ? { baseURL: baseUrl } : {}),
      });
    case "anthropic":
      return createAnthropic({ apiKey });
    case "google":
      return createGoogleGenerativeAI({ apiKey });
    case "mistral":
      return createMistral({ apiKey });
    case "deepseek":
      return createOpenAI({
        apiKey,
        baseURL: baseUrl || "https://api.deepseek.com",
      });
    case "custom":
      return createOpenAI({
        apiKey,
        baseURL: baseUrl || undefined,
      });
    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }
}

export function getDefaultModel(provider: string): string {
  switch (provider) {
    case "openai":
      return "gpt-4o";
    case "anthropic":
      return "claude-sonnet-4-20250514";
    case "google":
      return "gemini-2.0-flash";
    case "mistral":
      return "mistral-large-latest";
    case "deepseek":
      return "deepseek-chat";
    default:
      return "gpt-4o";
  }
}
