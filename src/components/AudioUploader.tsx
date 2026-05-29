"use client";

import { useEffect, useMemo, useRef } from "react";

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

const ACCEPTED_AUDIO_TYPES = Array.from(ALLOWED_MIME_TYPES).join(",");

type AudioUploaderProps = {
  selectedFile: File | null;
  isLoading: boolean;
  onFileSelect: (file: File | null) => void;
  onError: (message: string) => void;
  onSubmit: () => void;
};

function formatFileSize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const megabytes = bytes / 1024 / 1024;

  if (megabytes >= 1) {
    return `${megabytes.toFixed(2)} MB`;
  }

  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function AudioUploader({
  selectedFile,
  isLoading,
  onFileSelect,
  onError,
  onSubmit,
}: AudioUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const fileSummary = useMemo(() => {
    if (!selectedFile) {
      return null;
    }

    return {
      name: selectedFile.name || "Untitled audio",
      size: formatFileSize(selectedFile.size),
      type: selectedFile.type || "Unknown type",
    };
  }, [selectedFile]);

  const previewUrl = useMemo(() => {
    if (!selectedFile) {
      return null;
    }

    return URL.createObjectURL(selectedFile);
  }, [selectedFile]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function validateAndSelectFile(file: File | null) {
    if (!file) {
      onFileSelect(null);
      return;
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      onFileSelect(null);
      onError(`Unsupported audio type "${file.type || "unknown"}".`);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      onFileSelect(null);
      onError("Audio file is too large. Maximum size is 25MB.");
      return;
    }

    onFileSelect(file);
  }

  return (
    <section className="group flex h-full flex-col rounded-3xl border border-zinc-200 bg-white p-5 shadow-xl shadow-zinc-200/70 transition hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-zinc-300/60 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
            Upload Audio
          </p>
          <h2 className="text-2xl font-semibold text-zinc-950">
            Choose a file
          </h2>
          <p className="max-w-2xl text-sm leading-6 text-zinc-600">
            Upload WebM, MP3, WAV, MP4, or M4A audio up to 25MB.
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-100">
          Option 1
        </span>
      </div>

      <div className="mt-6 flex flex-1 flex-col rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/80 p-5 transition group-hover:border-emerald-200 group-hover:bg-emerald-50/30">
        <label htmlFor="audio-upload" className="sr-only">
          Select audio file
        </label>
        <input
          id="audio-upload"
          ref={inputRef}
          type="file"
          accept={ACCEPTED_AUDIO_TYPES}
          className="sr-only"
          onChange={(event) =>
            validateAndSelectFile(event.currentTarget.files?.[0] ?? null)
          }
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-zinc-950">
              {fileSummary ? fileSummary.name : "No file selected"}
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              {fileSummary
                ? `${fileSummary.size} - ${fileSummary.type}`
                : "Select a local audio file to prepare it for transcription."}
            </p>
          </div>

          <button
            type="button"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-900 shadow-sm transition hover:border-zinc-400 hover:bg-zinc-50 focus:outline-none focus:ring-4 focus:ring-emerald-600/15 disabled:cursor-not-allowed disabled:opacity-55"
            disabled={isLoading}
            onClick={() => inputRef.current?.click()}
          >
            Browse files
          </button>
        </div>

        {previewUrl ? (
          <audio
            controls
            className="mt-5 w-full rounded-xl"
            src={previewUrl}
            aria-label="Selected audio preview"
          />
        ) : null}
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          className="inline-flex h-12 items-center justify-center rounded-xl bg-zinc-950 px-5 text-sm font-semibold text-white shadow-lg shadow-zinc-900/15 transition hover:bg-zinc-800 focus:outline-none focus:ring-4 focus:ring-zinc-950/15 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600 disabled:shadow-none"
          disabled={!selectedFile || isLoading}
          onClick={onSubmit}
        >
          {isLoading ? "Transcribing..." : "Transcribe Audio"}
        </button>

        {selectedFile ? (
          <button
            type="button"
            className="inline-flex h-12 items-center justify-center rounded-xl px-4 text-sm font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950 focus:outline-none focus:ring-4 focus:ring-zinc-400/15 disabled:cursor-not-allowed disabled:opacity-55"
            disabled={isLoading}
            onClick={() => {
              onFileSelect(null);

              if (inputRef.current) {
                inputRef.current.value = "";
              }
            }}
          >
            Clear selection
          </button>
        ) : null}
      </div>
    </section>
  );
}
