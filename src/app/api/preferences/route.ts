import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { updatePreferenceSchema } from "@/lib/validations";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const preferences = await db.userPreference.findMany({
    where: { userId: session.user.id },
    orderBy: { key: "asc" },
  });

  return NextResponse.json(preferences);
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = updatePreferenceSchema.parse(body);

    const preference = await db.userPreference.upsert({
      where: {
        userId_key: { userId: session.user.id, key: data.key },
      },
      create: {
        userId: session.user.id,
        key: data.key,
        value: data.value,
      },
      update: {
        value: data.value,
      },
    });

    return NextResponse.json(preference);
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json({ error: error.errors[0]?.message }, { status: 422 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
