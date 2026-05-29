import { prisma } from "@/lib/prisma";
import type { Transcription } from "@/types/transcription";

type CreateTranscriptionInput = {
  userId?: string | null;
  text: string;
  fileName?: string | null;
  mimeType?: string | null;
  provider: string;
  model?: string | null;
  duration?: number | null;
};

function serializeTranscription(transcription: {
  id: string;
  userId: string | null;
  text: string;
  fileName: string | null;
  mimeType: string | null;
  provider: string;
  model: string | null;
  duration: number | null;
  createdAt: Date;
  updatedAt: Date;
}): Transcription {
  return {
    ...transcription,
    createdAt: transcription.createdAt.toISOString(),
    updatedAt: transcription.updatedAt.toISOString(),
  };
}

export async function createTranscription(
  input: CreateTranscriptionInput,
): Promise<Transcription> {
  const transcription = await prisma.transcription.create({
    data: {
      text: input.text,
      userId: input.userId,
      fileName: input.fileName,
      mimeType: input.mimeType,
      provider: input.provider,
      model: input.model,
      duration: input.duration,
    },
  });

  return serializeTranscription(transcription);
}

export async function getRecentTranscriptions(
  userId: string,
): Promise<Transcription[]> {
  const transcriptions = await prisma.transcription.findMany({
    where: {
      userId,
    },
    take: 20,
    orderBy: {
      createdAt: "desc",
    },
  });

  return transcriptions.map(serializeTranscription);
}
