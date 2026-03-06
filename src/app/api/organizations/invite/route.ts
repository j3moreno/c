import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { inviteUserSchema } from "@/lib/validations";
import { nanoid } from "nanoid";
import { createAuditLog } from "@/lib/api-utils";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orgId = (session as any).organizationId;
  const permissions = (session as any).permissions as string[];
  if (!permissions?.includes("invite_users")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const data = inviteUserSchema.parse(body);

    // Check if already a member
    const existingUser = await db.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      const existingMember = await db.organizationMember.findUnique({
        where: {
          userId_organizationId: { userId: existingUser.id, organizationId: orgId },
        },
      });
      if (existingMember) {
        return NextResponse.json({ error: "User is already a member" }, { status: 409 });
      }
    }

    const invitation = await db.invitation.create({
      data: {
        email: data.email,
        organizationId: orgId,
        roleId: data.roleId,
        token: nanoid(32),
        sentById: session.user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    await createAuditLog(orgId, "invite", "user", invitation.id, session.user.id, {
      email: data.email,
    });

    // TODO: Send invitation email

    return NextResponse.json({ success: true, invitation: { id: invitation.id } }, { status: 201 });
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json({ error: error.errors[0]?.message }, { status: 422 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
