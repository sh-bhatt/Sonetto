import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

type DeepgramTokenResponse = {
  access_token?: string;
  expires_in?: number;
};

export const runtime = "nodejs";

export async function GET() {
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

    const apiKey = process.env.DEEPGRAM_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing DEEPGRAM_API_KEY",
        },
        { status: 500 },
      );
    }

    const response = await fetch("https://api.deepgram.com/v1/auth/grant", {
      method: "POST",
      headers: {
        Authorization: `Token ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
      cache: "no-store",
    });

    const responseBody = await response.text();

    if (!response.ok) {
      console.error("Deepgram token grant failed", {
        status: response.status,
        statusText: response.statusText,
        body: responseBody,
      });

      return NextResponse.json(
        {
          success: false,
          error: "Failed to create a temporary Deepgram token.",
          status: response.status,
          statusText: response.statusText,
          details: responseBody,
        },
        { status: 500 },
      );
    }

    const data = JSON.parse(responseBody) as DeepgramTokenResponse;

    if (!data.access_token) {
      return NextResponse.json(
        {
          success: false,
          error: "Deepgram token response did not include access_token.",
          details: data,
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      token: data.access_token,
      expiresIn: data.expires_in,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        error: "Unexpected server error while creating Deepgram token.",
      },
      { status: 500 },
    );
  }
}
