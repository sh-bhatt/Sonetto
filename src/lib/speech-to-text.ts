const DEEPGRAM_URL =
  "https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true&language=multi";

type DeepgramResponse = {
  metadata?: {
    duration?: number;
  };
  results?: {
    channels?: Array<{
      alternatives?: Array<{
        transcript?: string;
      }>;
    }>;
  };
};

export type DeepgramTranscriptionResult = {
  text: string;
  duration: number | null;
};

export async function transcribeAudioWithDeepgram(
  file: File,
): Promise<DeepgramTranscriptionResult> {
  const apiKey = process.env.DEEPGRAM_API_KEY;

  if (!apiKey) {
    throw new Error("Missing DEEPGRAM_API_KEY environment variable.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const audioBuffer = Buffer.from(arrayBuffer);

  const response = await fetch(DEEPGRAM_URL, {
    method: "POST",
    headers: {
      Authorization: `Token ${apiKey}`,
      "Content-Type": file.type,
    },
    body: audioBuffer,
  });

  if (!response.ok) {
    const errorMessage = await response.text();

    throw new Error(
      `Deepgram transcription failed with status ${response.status}: ${errorMessage}`,
    );
  }

  const data = (await response.json()) as DeepgramResponse;
  const transcript =
    data.results?.channels?.[0]?.alternatives?.[0]?.transcript?.trim() ?? "";

  if (!transcript) {
    throw new Error("Deepgram returned an empty transcript.");
  }

  return {
    text: transcript,
    duration: data.metadata?.duration ?? null,
  };
}
