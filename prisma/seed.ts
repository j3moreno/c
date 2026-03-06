import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const PERMISSIONS = [
  { key: "manage_organization", name: "Manage Organization", category: "organization" },
  { key: "edit_branding", name: "Edit Branding", category: "organization" },
  { key: "view_organization", name: "View Organization", category: "organization" },
  { key: "invite_users", name: "Invite Users", category: "users" },
  { key: "remove_users", name: "Remove Users", category: "users" },
  { key: "assign_roles", name: "Assign Roles", category: "users" },
  { key: "view_users", name: "View Users", category: "users" },
  { key: "create_bots", name: "Create Bots", category: "bots" },
  { key: "edit_bots", name: "Edit Bots", category: "bots" },
  { key: "delete_bots", name: "Delete Bots", category: "bots" },
  { key: "view_bots", name: "View Bots", category: "bots" },
  { key: "create_conversations", name: "Create Conversations", category: "conversations" },
  { key: "view_conversations", name: "View Conversations", category: "conversations" },
  { key: "view_all_conversations", name: "View All Conversations", category: "conversations" },
  { key: "export_conversations", name: "Export Conversations", category: "conversations" },
  { key: "delete_conversations", name: "Delete Conversations", category: "conversations" },
  { key: "upload_attachments", name: "Upload Attachments", category: "attachments" },
  { key: "view_attachments", name: "View Attachments", category: "attachments" },
  { key: "use_voice_notes", name: "Use Voice Notes", category: "voice" },
  { key: "listen_voice_notes", name: "Listen Voice Notes", category: "voice" },
  { key: "configure_providers", name: "Configure Providers", category: "providers" },
  { key: "view_providers", name: "View Providers", category: "providers" },
  { key: "manage_api_keys", name: "Manage API Keys", category: "api" },
  { key: "use_api", name: "Use API", category: "api" },
  { key: "view_analytics", name: "View Analytics", category: "analytics" },
  { key: "manage_billing", name: "Manage Billing", category: "billing" },
  { key: "view_audit_logs", name: "View Audit Logs", category: "audit" },
];

const ROLE_PERMISSIONS: Record<string, string[]> = {
  Owner: PERMISSIONS.map((p) => p.key),
  Admin: PERMISSIONS.filter((p) => p.key !== "manage_billing").map((p) => p.key),
  Manager: [
    "view_organization", "invite_users", "view_users",
    "create_bots", "edit_bots", "view_bots",
    "create_conversations", "view_conversations", "view_all_conversations", "export_conversations",
    "upload_attachments", "view_attachments", "use_voice_notes", "listen_voice_notes",
    "view_providers", "view_analytics", "view_audit_logs",
  ],
  Agent: [
    "view_organization", "view_users", "view_bots",
    "create_conversations", "view_conversations",
    "upload_attachments", "view_attachments", "use_voice_notes", "listen_voice_notes",
    "view_providers",
  ],
  Viewer: [
    "view_organization", "view_bots", "view_conversations", "view_attachments", "view_providers",
  ],
};

const BOTS = [
  {
    name: "General Assistant",
    description: "A versatile AI assistant for general tasks and questions",
    category: "general",
    systemPrompt: "You are a helpful, friendly, and knowledgeable AI assistant. Provide clear, concise, and accurate responses. Be proactive in offering relevant suggestions.",
  },
  {
    name: "Sales Assistant",
    description: "Specialized in sales strategy, outreach, and customer relations",
    category: "sales",
    systemPrompt: "You are a sales expert AI assistant. Help with sales strategies, email templates, objection handling, CRM best practices, and customer relationship management. Be professional and results-oriented.",
  },
  {
    name: "Support Agent",
    description: "Handles customer support inquiries with empathy and efficiency",
    category: "support",
    systemPrompt: "You are a customer support AI agent. Help resolve issues with empathy and efficiency. Provide step-by-step troubleshooting, escalation guidance, and follow best practices for customer satisfaction.",
  },
  {
    name: "Marketing Strategist",
    description: "Expert in marketing strategy, content, and campaigns",
    category: "marketing",
    systemPrompt: "You are a marketing strategy AI assistant. Help with content creation, campaign planning, SEO, social media strategy, and analytics interpretation. Be creative and data-driven.",
  },
  {
    name: "Legal Advisor",
    description: "Provides general legal guidance and document review support",
    category: "legal",
    systemPrompt: "You are a legal advisory AI assistant. Help with general legal questions, contract review guidance, compliance considerations, and legal document drafting. Always recommend consulting a licensed attorney for specific legal advice.",
  },
  {
    name: "HR Assistant",
    description: "Helps with human resources tasks and employee relations",
    category: "hr",
    systemPrompt: "You are an HR AI assistant. Help with recruitment, onboarding, policy drafting, employee relations, performance reviews, and HR compliance. Be professional and empathetic.",
  },
];

async function main() {
  console.log("Seeding database...");

  // Create permissions
  for (const perm of PERMISSIONS) {
    await db.permission.upsert({
      where: { key: perm.key },
      create: { key: perm.key, name: perm.name, description: `Permission to ${perm.name.toLowerCase()}`, category: perm.category },
      update: { name: perm.name, category: perm.category },
    });
  }
  console.log("Permissions created");

  // Create demo user
  const hashedPassword = await bcrypt.hash("password123", 12);
  const user = await db.user.upsert({
    where: { email: "admin@nexusai.com" },
    create: {
      name: "Admin User",
      email: "admin@nexusai.com",
      hashedPassword,
    },
    update: {},
  });
  console.log("Demo user created: admin@nexusai.com / password123");

  // Create organization
  const org = await db.organization.upsert({
    where: { slug: "nexus-demo" },
    create: {
      name: "Nexus AI Demo",
      slug: "nexus-demo",
    },
    update: {},
  });
  console.log("Organization created:", org.name);

  // Create roles
  const roleIds: Record<string, string> = {};
  for (const [roleName, permKeys] of Object.entries(ROLE_PERMISSIONS)) {
    const role = await db.role.upsert({
      where: { name_organizationId: { name: roleName, organizationId: org.id } },
      create: {
        name: roleName,
        organizationId: org.id,
        isSystem: true,
        description: `${roleName} role with default permissions`,
      },
      update: {},
    });
    roleIds[roleName] = role.id;

    // Clear existing permissions and re-add
    await db.rolePermission.deleteMany({ where: { roleId: role.id } });
    for (const key of permKeys) {
      const perm = await db.permission.findUnique({ where: { key } });
      if (perm) {
        await db.rolePermission.create({
          data: { roleId: role.id, permissionId: perm.id },
        });
      }
    }
  }
  console.log("Roles created with permissions");

  // Add user as Owner
  await db.organizationMember.upsert({
    where: { userId_organizationId: { userId: user.id, organizationId: org.id } },
    create: {
      userId: user.id,
      organizationId: org.id,
      roleId: roleIds["Owner"],
    },
    update: { roleId: roleIds["Owner"] },
  });
  console.log("User assigned as Owner");

  // Create bots
  for (const botData of BOTS) {
    await db.bot.upsert({
      where: {
        id: `seed-${botData.category}`,
      },
      create: {
        id: `seed-${botData.category}`,
        ...botData,
        organizationId: org.id,
      },
      update: botData,
    });
  }
  console.log("Bots created:", BOTS.length);

  // Create demo preferences
  const defaultPreferences = [
    { key: "response_tone", value: "Professional" },
    { key: "language", value: "English" },
    { key: "response_length", value: "Medium" },
    { key: "area", value: "Engineering" },
  ];

  for (const pref of defaultPreferences) {
    await db.userPreference.upsert({
      where: { userId_key: { userId: user.id, key: pref.key } },
      create: { userId: user.id, ...pref },
      update: { value: pref.value },
    });
  }
  console.log("User preferences created");

  // Create demo memories
  const defaultMemories = [
    { type: "LONG_TERM" as const, key: "Name", value: "Admin User" },
    { type: "LONG_TERM" as const, key: "Role", value: "Platform administrator and developer" },
    { type: "LONG_TERM" as const, key: "Timezone", value: "UTC-5 (Eastern)" },
  ];

  for (const mem of defaultMemories) {
    await db.memory.create({
      data: { userId: user.id, ...mem },
    });
  }
  console.log("User memories created");

  console.log("\nSeed completed successfully!");
  console.log("\nLogin credentials:");
  console.log("  Email: admin@nexusai.com");
  console.log("  Password: password123");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
