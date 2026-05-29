export interface Transcription {
  id: string;
  userId: string | null;
  text: string;
  fileName: string | null;
  mimeType: string | null;
  provider: string;
  model: string | null;
  duration: number | null;
  createdAt: string;
  updatedAt: string;
}
