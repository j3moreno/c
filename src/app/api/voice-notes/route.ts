import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "voice-notes");

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const permissions = (session as any).permissions as string[];
  if (!permissions?.includes("use_voice_notes")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const audio = formData.get("audio") as File | null;
    const messageId = formData.get("messageId") as string;
    const duration = formData.get("duration") as string | null;

    if (!audio || !messageId) {
      return NextResponse.json({ error: "Audio and messageId required" }, { status: 400 });
    }

    await mkdir(UPLOAD_DIR, { recursive: true });

    const storageKey = `voice-notes/${Date.now()}-${Math.random().toString(36).slice(2)}.webm`;
    const filePath = path.join(process.cwd(), "uploads", storageKey);

    const buffer = Buffer.from(await audio.arrayBuffer());
    await writeFile(filePath, buffer);

    // TODO: Transcribe using AI provider (e.g., OpenAI Whisper)
    const transcript = null;

    const voiceNote = await db.voiceNote.create({
      data: {
        messageId,
        userId: session.user.id,
        storageKey,
        duration: duration ? parseInt(duration) : null,
        transcript,
      },
    });

    return NextResponse.json(voiceNote, { status: 201 });
  } catch (error) {
    console.error("Voice note error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
