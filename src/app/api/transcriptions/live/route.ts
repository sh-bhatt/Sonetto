import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { createTranscription } from "@/lib/transcriptions";

type LiveTranscriptionRequest = {
  text?: string;
  provider?: string;
  model?: string;
};

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
        },
        { status: 401 },
      );
    }

    const body = (await request.json()) as LiveTranscriptionRequest;
    const text = body.text?.trim() ?? "";

    if (!text) {
      return NextResponse.json(
        {
          success: false,
          error: "Live transcript text is required.",
        },
        { status: 400 },
      );
    }

    const transcription = await createTranscription({
      userId: user.id,
      text,
      fileName: "Live transcription",
      mimeType: "audio/live",
      provider: body.provider || "deepgram",
      model: body.model || "nova-3-live",
      duration: null,
    });

    return NextResponse.json({
      success: true,
      transcription,
    });
  } catch (error) {
    console.error("Failed to save live transcription:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to save live transcription.",
      },
      { status: 500 },
    );
  }
}
