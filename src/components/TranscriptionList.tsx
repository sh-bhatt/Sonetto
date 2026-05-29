"use client";

import type { Transcription } from "@/types/transcription";

type TranscriptionListProps = {
  transcriptions: Transcription[];
  isLoading: boolean;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatDuration(duration: number | null) {
  if (duration === null) {
    return null;
  }

  return `${duration.toFixed(1)}s`;
}

export function TranscriptionList({
  transcriptions,
  isLoading,
}: TranscriptionListProps) {
  return (
    <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-xl shadow-zinc-200/70 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            History
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-zinc-950">
            Transcript history
          </h2>
        </div>
        <span className="rounded-full bg-zinc-100 px-3 py-1 text-sm font-semibold text-zinc-600">
          {transcriptions.length}/20
        </span>
      </div>

      {isLoading ? (
        <div className="mt-6 grid gap-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4"
            >
              <div className="h-4 w-2/3 rounded-full bg-zinc-200" />
              <div className="mt-3 h-3 w-1/3 rounded-full bg-zinc-200" />
              <div className="mt-4 h-16 rounded-2xl bg-zinc-200" />
            </div>
          ))}
        </div>
      ) : null}

      {!isLoading && transcriptions.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-6">
          <p className="font-semibold text-zinc-950">No saved transcripts yet</p>
          <p className="mt-2 text-sm leading-6 text-zinc-600">
            Upload, record, or use live transcription to build your private
            history. The newest 20 items will appear here.
          </p>
        </div>
      ) : null}

      {transcriptions.length > 0 ? (
        <div className="mt-6 grid gap-4">
          {transcriptions.map((transcription) => {
            const duration = formatDuration(transcription.duration);

            return (
              <article
                key={transcription.id}
                className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-zinc-300 hover:bg-white hover:shadow-md"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-zinc-950">
                      {transcription.fileName || "Untitled audio"}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-500">
                      {formatDate(transcription.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-md border border-zinc-200 bg-white px-2 py-1 font-semibold text-zinc-700">
                      {transcription.provider}
                    </span>
                    {transcription.model ? (
                      <span className="rounded-md border border-zinc-200 bg-white px-2 py-1 font-semibold text-zinc-700">
                        {transcription.model}
                      </span>
                    ) : null}
                    {duration ? (
                      <span className="rounded-md border border-zinc-200 bg-white px-2 py-1 font-semibold text-zinc-700">
                        {duration}
                      </span>
                    ) : null}
                  </div>
                </div>

                <p className="mt-4 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl bg-white/70 p-3 text-sm leading-6 text-zinc-700">
                  {transcription.text}
                </p>
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
