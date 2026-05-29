import { NextResponse } from "next/server";

import { transcribeAudioWithDeepgram } from "@/lib/speech-to-text";
import { createClient } from "@/lib/supabase/server";
import {
  createTranscription,
  getRecentTranscriptions,
} from "@/lib/transcriptions";

const MAX_FILE_SIZE = 25 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
  "audio/webm",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/m4a",
]);

export const runtime = "nodejs";

async function getAuthenticatedUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user;
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
        },
        { status: 401 },
      );
    }

    const transcriptions = await getRecentTranscriptions(user.id);

    return NextResponse.json({
      success: true,
      transcriptions,
    });
  } catch (error) {
    console.error("Failed to fetch transcriptions:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch transcriptions.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
        },
        { status: 401 },
      );
    }

    const formData = await request.formData();
    const audio = formData.get("audio");

    if (!(audio instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Upload an audio file using the form field name "audio".',
        },
        { status: 400 },
      );
    }

    if (!ALLOWED_MIME_TYPES.has(audio.type)) {
      return NextResponse.json(
        {
          success: false,
          error: `Unsupported audio type "${audio.type || "unknown"}".`,
        },
        { status: 400 },
      );
    }

    if (audio.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: "Audio file is too large. Maximum size is 25MB.",
        },
        { status: 413 },
      );
    }

    const transcriptionResult = await transcribeAudioWithDeepgram(audio);

    const transcription = await createTranscription({
      userId: user.id,
      text: transcriptionResult.text,
      fileName: audio.name || null,
      mimeType: audio.type || null,
      provider: "deepgram",
      model: "nova-3",
      duration: transcriptionResult.duration,
    });

    return NextResponse.json({
      success: true,
      transcription,
    });
  } catch (error) {
    console.error("Failed to create transcription:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to create transcription.",
      },
      { status: 500 },
    );
  }
}
