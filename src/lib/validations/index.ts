import { z } from "zod";

// Auth
export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  organizationName: z.string().min(2, "Organization name must be at least 2 characters").optional(),
});

// Organization
export const updateOrganizationSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  logo: z.string().url().optional().nullable(),
  branding: z.record(z.unknown()).optional(),
  settings: z.record(z.unknown()).optional(),
});

// Invitation
export const inviteUserSchema = z.object({
  email: z.string().email("Invalid email address"),
  roleId: z.string().cuid(),
});

// Bot
export const createBotSchema = z.object({
  name: z.string().min(2, "Bot name must be at least 2 characters").max(100),
  description: z.string().max(500).optional(),
  systemPrompt: z.string().max(10000).optional(),
  category: z.string().max(50).optional(),
  avatar: z.string().url().optional().nullable(),
  settings: z.record(z.unknown()).optional(),
});

export const updateBotSchema = createBotSchema.partial().extend({
  isActive: z.boolean().optional(),
});

// Provider
export const createProviderSchema = z.object({
  provider: z.enum(["openai", "anthropic", "google", "mistral", "deepseek", "custom"]),
  name: z.string().min(2).max(100),
  apiKey: z.string().min(1, "API key is required"),
  baseUrl: z.string().url().optional().nullable(),
  models: z.array(z.string()).optional(),
  settings: z.record(z.unknown()).optional(),
});

// Conversation
export const createConversationSchema = z.object({
  title: z.string().max(200).optional(),
  botId: z.string().cuid(),
  providerConfigId: z.string().cuid().optional(),
  model: z.string().max(100).optional(),
  temperature: z.number().min(0).max(2).optional(),
  systemPrompt: z.string().max(10000).optional(),
  maxTokens: z.number().int().min(1).max(128000).optional(),
});

// Message
export const sendMessageSchema = z.object({
  content: z.string().min(1).max(100000),
  attachmentIds: z.array(z.string()).optional(),
  voiceNoteId: z.string().optional(),
});

// Memory
export const createMemorySchema = z.object({
  type: z.enum(["SHORT_TERM", "LONG_TERM", "SEMANTIC"]),
  key: z.string().min(1).max(200),
  value: z.string().min(1).max(10000),
  conversationId: z.string().optional(),
});

// Preferences
export const updatePreferenceSchema = z.object({
  key: z.string().min(1).max(100),
  value: z.string().min(1).max(5000),
});

// API Key
export const createApiKeySchema = z.object({
  name: z.string().min(2).max(100),
  scopes: z.array(z.string()),
  expiresAt: z.string().datetime().optional(),
});

// Role
export const createRoleSchema = z.object({
  name: z.string().min(2).max(50),
  description: z.string().max(200).optional(),
  permissionIds: z.array(z.string()),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateBotInput = z.infer<typeof createBotSchema>;
export type CreateProviderInput = z.infer<typeof createProviderSchema>;
export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type CreateMemoryInput = z.infer<typeof createMemorySchema>;
export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
