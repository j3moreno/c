import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { registerSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";
import { PERMISSIONS, ROLE_TEMPLATES } from "@/lib/permissions";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = registerSchema.parse(body);

    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { email: data.email },
    });
    if (existingUser) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);

    // Create user, organization, roles, and permissions in a transaction
    const result = await db.$transaction(async (tx) => {
      // 1. Create user
      const user = await tx.user.create({
        data: {
          name: data.name,
          email: data.email,
          hashedPassword,
        },
      });

      // 2. Create organization
      const orgName = data.organizationName || `${data.name}'s Organization`;
      let slug = slugify(orgName);

      // Ensure slug is unique
      const existing = await tx.organization.findUnique({ where: { slug } });
      if (existing) {
        slug = `${slug}-${Date.now().toString(36)}`;
      }

      const organization = await tx.organization.create({
        data: {
          name: orgName,
          slug,
        },
      });

      // 3. Ensure all permissions exist
      const allPermissions = Object.values(PERMISSIONS);
      for (const key of allPermissions) {
        await tx.permission.upsert({
          where: { key },
          create: {
            key,
            name: key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
            description: `Permission to ${key.replace(/_/g, " ")}`,
            category: key.split("_").slice(0, -1).join("_") || "general",
          },
          update: {},
        });
      }

      // 4. Create roles with permissions
      const roles: Record<string, string> = {};
      for (const [roleName, rolePermissions] of Object.entries(ROLE_TEMPLATES)) {
        const role = await tx.role.create({
          data: {
            name: roleName,
            organizationId: organization.id,
            isSystem: true,
            description: `${roleName} role with default permissions`,
          },
        });
        roles[roleName] = role.id;

        // Assign permissions to role
        for (const permKey of rolePermissions) {
          const perm = await tx.permission.findUnique({ where: { key: permKey } });
          if (perm) {
            await tx.rolePermission.create({
              data: { roleId: role.id, permissionId: perm.id },
            });
          }
        }
      }

      // 5. Add user as Owner
      await tx.organizationMember.create({
        data: {
          userId: user.id,
          organizationId: organization.id,
          roleId: roles["Owner"],
        },
      });

      // 6. Create default bot
      await tx.bot.create({
        data: {
          name: "General Assistant",
          description: "A general-purpose AI assistant for your organization",
          category: "general",
          systemPrompt:
            "You are a helpful AI assistant. Provide clear, concise, and accurate responses.",
          organizationId: organization.id,
        },
      });

      return { user, organization };
    });

    return NextResponse.json(
      {
        user: { id: result.user.id, name: result.user.name, email: result.user.email },
        organization: {
          id: result.organization.id,
          name: result.organization.name,
          slug: result.organization.slug,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json(
        { error: error.errors[0]?.message ?? "Validation error" },
        { status: 422 }
      );
    }
    console.error("Registration error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
