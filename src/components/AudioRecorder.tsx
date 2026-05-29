"use client";

import { useEffect, useRef, useState } from "react";

type AudioRecorderProps = {
  isLoading: boolean;
  onTranscribe: (file: File) => void;
  onError: (message: string) => void;
};

type RecordingStatus = "idle" | "recording" | "recorded";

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

export function AudioRecorder({
  isLoading,
  onTranscribe,
  onError,
}: AudioRecorderProps) {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  const [status, setStatus] = useState<RecordingStatus>("idle");
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [recordedFile, setRecordedFile] = useState<File | null>(null);
  const [recorderError, setRecorderError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopMicrophoneTracks();

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  function stopMicrophoneTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  function resetRecording() {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }

    chunksRef.current = [];
    setRecordedAudioUrl(null);
    setRecordedFile(null);
    setStatus("idle");
    setRecorderError(null);
  }

  async function startRecording() {
    setRecorderError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      const message = "This browser does not support microphone recording.";
      setRecorderError(message);
      onError(message);
      return;
    }

    if (!window.MediaRecorder) {
      const message = "This browser does not support MediaRecorder.";
      setRecorderError(message);
      onError(message);
      return;
    }

    try {
      resetRecording();

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "audio/webm",
      });

      streamRef.current = stream;
      chunksRef.current = [];
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        stopMicrophoneTracks();

        const recordingBlob = new Blob(chunksRef.current, {
          type: "audio/webm",
        });

        if (recordingBlob.size === 0) {
          const message = "Recording is empty. Please try recording again.";
          setRecorderError(message);
          onError(message);
          setStatus("idle");
          return;
        }

        const nextFile = new File([recordingBlob], "recording.webm", {
          type: "audio/webm",
        });
        const nextUrl = URL.createObjectURL(recordingBlob);

        audioUrlRef.current = nextUrl;
        setRecordedFile(nextFile);
        setRecordedAudioUrl(nextUrl);
        setStatus("recorded");
      };

      mediaRecorder.onerror = () => {
        const message = "Recording failed. Please try again.";
        setRecorderError(message);
        onError(message);
        stopMicrophoneTracks();
        setStatus("idle");
      };

      mediaRecorder.start();
      setStatus("recording");
    } catch (error) {
      stopMicrophoneTracks();

      const message =
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Microphone permission was denied."
          : "Could not start microphone recording.";

      setRecorderError(message);
      onError(message);
      setStatus("idle");
    }
  }

  function stopRecording() {
    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
      return;
    }

    stopMicrophoneTracks();
    setStatus("idle");
  }

  return (
    <section className="group flex h-full flex-col rounded-3xl border border-zinc-200 bg-white p-5 shadow-xl shadow-zinc-200/70 transition hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-zinc-300/60 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
            Record Audio
          </p>
          <h2 className="text-2xl font-semibold text-zinc-950">
            Use microphone
          </h2>
          <p className="max-w-2xl text-sm leading-6 text-zinc-600">
            Capture a short clip, preview it, then transcribe it through the
            same secure API.
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-100">
          Option 2
        </span>
      </div>

      <div className="mt-6 flex flex-1 flex-col rounded-2xl border border-zinc-200 bg-zinc-50/80 p-5 transition group-hover:border-emerald-200 group-hover:bg-emerald-50/30">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-zinc-950">
              {status === "recording"
                ? "Recording in progress"
                : recordedFile
                  ? recordedFile.name
                  : "No recording yet"}
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              {status === "recording"
                ? "Speak clearly, then stop when you are ready."
                : recordedFile
                  ? `${formatFileSize(recordedFile.size)} - audio/webm`
                  : "Microphone permission is requested when recording starts."}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {status === "recording" ? (
              <button
                type="button"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-red-600 px-4 text-sm font-semibold text-white shadow-lg shadow-red-600/15 transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-600/20 disabled:cursor-not-allowed disabled:bg-red-300"
                disabled={isLoading}
                onClick={stopRecording}
              >
                Stop Recording
              </button>
            ) : (
              <button
                type="button"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-900 shadow-sm transition hover:border-zinc-400 hover:bg-zinc-50 focus:outline-none focus:ring-4 focus:ring-emerald-600/15 disabled:cursor-not-allowed disabled:opacity-55"
                disabled={isLoading}
                onClick={startRecording}
              >
                Start Recording
              </button>
            )}
          </div>
        </div>

        {status === "recording" ? (
          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600 shadow-sm shadow-red-600" />
            Recording now
          </div>
        ) : null}

        {recordedAudioUrl ? (
          <audio
            controls
            className="mt-5 w-full rounded-xl"
            src={recordedAudioUrl}
            aria-label="Recorded audio preview"
          />
        ) : null}

        {recorderError ? (
          <p className="mt-4 text-sm font-medium text-red-700">
            {recorderError}
          </p>
        ) : null}
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          className="inline-flex h-12 items-center justify-center rounded-xl bg-zinc-950 px-5 text-sm font-semibold text-white shadow-lg shadow-zinc-900/15 transition hover:bg-zinc-800 focus:outline-none focus:ring-4 focus:ring-zinc-950/15 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600 disabled:shadow-none"
          disabled={!recordedFile || status === "recording" || isLoading}
          onClick={() => {
            if (!recordedFile) {
              const message = "Recording is empty. Please record audio first.";
              setRecorderError(message);
              onError(message);
              return;
            }

            onTranscribe(recordedFile);
          }}
        >
          {isLoading ? "Transcribing..." : "Transcribe Recording"}
        </button>

        {recordedFile ? (
          <button
            type="button"
            className="inline-flex h-12 items-center justify-center rounded-xl px-4 text-sm font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950 focus:outline-none focus:ring-4 focus:ring-zinc-400/15 disabled:cursor-not-allowed disabled:opacity-55"
            disabled={isLoading || status === "recording"}
            onClick={resetRecording}
          >
            Clear recording
          </button>
        ) : null}
      </div>
    </section>
  );
}
