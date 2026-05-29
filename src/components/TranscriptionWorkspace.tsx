"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { AudioRecorder } from "@/components/AudioRecorder";
import { AudioUploader } from "@/components/AudioUploader";
import { LiveTranscription } from "@/components/LiveTranscription";
import { TranscriptionList } from "@/components/TranscriptionList";
import { createClient } from "@/lib/supabase/client";
import type { Transcription } from "@/types/transcription";

const MODE_BADGES = ["Upload", "Record", "Live", "Hindi", "Hinglish"];

type HistoryResponse =
  | {
      success: true;
      transcriptions: Transcription[];
    }
  | {
      success: false;
      error: string;
    };

type UploadResponse =
  | {
      success: true;
      transcription: Transcription;
    }
  | {
      success: false;
      error: string;
    };

async function requestTranscriptionHistory() {
  const response = await fetch("/api/transcriptions");
  const data = (await response.json()) as HistoryResponse;

  if (!response.ok || !data.success) {
    throw new Error(
      data.success ? "Failed to load transcriptions." : data.error,
    );
  }

  return data.transcriptions;
}

type TranscriptionWorkspaceProps = {
  userEmail: string;
};

function formatDashboardDate(value: string | undefined) {
  if (!value) {
    return "No activity yet";
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function TranscriptionWorkspace({ userEmail }: TranscriptionWorkspaceProps) {
  const router = useRouter();
  const supabase = createClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [latestTranscription, setLatestTranscription] =
    useState<Transcription | null>(null);
  const [history, setHistory] = useState<Transcription[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function refreshHistory() {
    setIsHistoryLoading(true);

    try {
      const transcriptions = await requestTranscriptionHistory();
      setHistory(transcriptions);
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Failed to load transcriptions.",
      );
    } finally {
      setIsHistoryLoading(false);
    }
  }

  useEffect(() => {
    async function loadInitialHistory() {
      try {
        const transcriptions = await requestTranscriptionHistory();
        setHistory(transcriptions);
      } catch (fetchError) {
        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Failed to load transcriptions.",
        );
      } finally {
        setIsHistoryLoading(false);
      }
    }

    void loadInitialHistory();
  }, []);

  async function transcribeFile(file: File, successMessage: string) {
    setError(null);
    setSuccess(null);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("audio", file);

      const response = await fetch("/api/transcriptions", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as UploadResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.success ? "Failed to transcribe audio." : data.error,
        );
      }

      setLatestTranscription(data.transcription);
      setSelectedFile(null);
      setSuccess(successMessage);
      await refreshHistory();
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Failed to transcribe audio.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  async function handleUploadSubmit() {
    if (!selectedFile) {
      setError("Choose an audio file before starting transcription.");
      return;
    }

    await transcribeFile(selectedFile, "Audio transcribed successfully.");
  }

  async function handleLiveSaved(transcription: Transcription) {
    setLatestTranscription(transcription);
    setSuccess("Live transcript saved successfully.");
    setError(null);
    await refreshHistory();
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const latestDate = formatDashboardDate(history[0]?.createdAt);

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_46%,#f8fafc_100%)] text-zinc-950">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
        <header className="sticky top-4 z-20 rounded-2xl border border-white/70 bg-white/85 px-4 py-3 shadow-lg shadow-zinc-900/5 backdrop-blur sm:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-950 text-sm font-semibold text-white">
                S
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-950">Sonetto</p>
                <p className="text-xs text-zinc-500">Speech-to-text workspace</p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <span className="max-w-full truncate rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-sm font-medium text-zinc-700 sm:max-w-72">
                {userEmail}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="w-fit rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50 focus:outline-none focus:ring-4 focus:ring-zinc-950/10"
              >
                Log out
              </button>
            </div>
          </div>
        </header>

        <section className="overflow-hidden rounded-[2rem] border border-white/80 bg-white/80 shadow-2xl shadow-zinc-900/10 backdrop-blur">
          <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:p-10">
            <div className="flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-700">
                  AI transcription suite
                </p>
                <p className="mt-4 bg-[linear-gradient(90deg,#0f172a,#047857)] bg-clip-text text-2xl font-semibold tracking-wide text-transparent sm:text-3xl">
                  Sonetto
                </p>
                <h1 className="mt-3 max-w-4xl text-4xl font-semibold leading-tight tracking-normal text-zinc-950 sm:text-5xl lg:text-6xl">
                  Convert speech into organized, searchable text.
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-7 text-zinc-600">
                  Upload audio, record clips, or stream your microphone live
                  through Deepgram, then save private transcript history to your
                  account.
                </p>
                <p className="mt-3 text-sm font-semibold text-emerald-700">
                  Supports English, Hindi, and Hinglish automatically.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap gap-2">
                {MODE_BADGES.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 shadow-sm"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-zinc-200 bg-zinc-950 p-5 text-white shadow-xl shadow-zinc-900/15">
              <p className="text-sm font-semibold text-zinc-300">
                Current workspace
              </p>
              <div className="mt-5 grid gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-3xl font-semibold">
                    {history.length}
                  </p>
                  <p className="mt-1 text-sm text-zinc-400">
                    Total transcriptions
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-lg font-semibold">{latestDate}</p>
                  <p className="mt-1 text-sm text-zinc-400">
                    Latest transcription
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-lg font-semibold">3 modes</p>
                  <p className="mt-1 text-sm text-zinc-400">
                    Upload, record, live
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {error ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 shadow-sm"
          >
            {error}
          </div>
        ) : null}

        {success ? (
          <div
            role="status"
            className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 shadow-sm"
          >
            {success}
          </div>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px] xl:items-start">
          <div className="flex flex-col gap-6">
            <div className="grid gap-6 xl:grid-cols-2">
              <AudioUploader
                selectedFile={selectedFile}
                isLoading={isUploading}
                onFileSelect={(file) => {
                  setSelectedFile(file);
                  setError(null);
                  setSuccess(null);
                }}
                onError={(message) => {
                  setError(message);
                  setSuccess(null);
                }}
                onSubmit={handleUploadSubmit}
              />

              <AudioRecorder
                isLoading={isUploading}
                onError={(message) => {
                  setError(message);
                  setSuccess(null);
                }}
                onTranscribe={(file) => {
                  void transcribeFile(
                    file,
                    "Recording transcribed successfully.",
                  );
                }}
              />
            </div>

            <LiveTranscription
              onSaved={(transcription) => {
                void handleLiveSaved(transcription);
              }}
              onError={(message) => {
                setError(message);
                setSuccess(null);
              }}
            />

            <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-xl shadow-zinc-200/70 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Latest result
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <h2 className="text-2xl font-semibold text-zinc-950">
                  Latest transcription
                </h2>
                {latestTranscription ? (
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                    Saved to database
                  </span>
                ) : null}
              </div>

              {isUploading ? (
                <div className="mt-6 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
                  <div className="h-4 w-52 rounded-full bg-zinc-200" />
                  <div className="mt-4 h-24 rounded-2xl bg-zinc-200" />
                  <p className="mt-4 text-sm font-medium text-zinc-600">
                    Processing audio with Deepgram...
                  </p>
                </div>
              ) : latestTranscription ? (
                <article className="mt-6 rounded-2xl border border-emerald-200 bg-[linear-gradient(135deg,#ecfdf5,#ffffff)] p-5 shadow-sm">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-zinc-950">
                        {latestTranscription.fileName || "Untitled audio"}
                      </p>
                      <p className="mt-1 text-sm text-zinc-600">
                        {latestTranscription.provider}
                        {latestTranscription.model
                          ? ` - ${latestTranscription.model}`
                          : ""}
                        {" - "}
                        {formatDashboardDate(latestTranscription.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                    <p className="whitespace-pre-wrap text-base leading-7 text-zinc-800">
                    {latestTranscription.text}
                    </p>
                  </div>
                </article>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-6">
                  <p className="font-semibold text-zinc-950">
                    No transcription selected yet
                  </p>
                  <p className="mt-2 text-sm leading-6 text-zinc-600">
                    Upload a file or record audio to show the newest transcript
                    here with its saved metadata.
                  </p>
                </div>
              )}
            </section>
          </div>

          <TranscriptionList
            transcriptions={history}
            isLoading={isHistoryLoading}
          />
        </div>
      </div>
    </main>
  );
}
