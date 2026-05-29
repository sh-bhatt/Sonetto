"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { Transcription } from "@/types/transcription";

const LIVE_DEEPGRAM_URL =
  "wss://api.deepgram.com/v1/listen?model=nova-3&smart_format=true&interim_results=true&language=multi";

const MEDIA_RECORDER_MIME_TYPES = ["audio/webm;codecs=opus", "audio/webm"];

type ConnectionStatus = "idle" | "connecting" | "live" | "stopping" | "error";

type TokenResponse =
  | {
      success: true;
      token: string;
      expiresIn?: number;
    }
  | {
      success: false;
      error: string;
    };

type SaveResponse =
  | {
      success: true;
      transcription: Transcription;
    }
  | {
      success: false;
      error: string;
    };

type DeepgramLiveMessage = {
  type?: string;
  is_final?: boolean;
  channel?: {
    alternatives?: Array<{
      transcript?: string;
    }>;
  };
  message?: string;
  error?: string;
};

type LiveTranscriptionProps = {
  onSaved: (transcription: Transcription) => void;
  onError: (message: string) => void;
};

async function requestTemporaryToken() {
  const response = await fetch("/api/deepgram-token", {
    cache: "no-store",
  });
  const data = (await response.json()) as TokenResponse;

  if (!response.ok || !data.success) {
    throw new Error(data.success ? "Token request failed." : data.error);
  }

  return data.token;
}

export function LiveTranscription({
  onSaved,
  onError,
}: LiveTranscriptionProps) {
  const socketRef = useRef<WebSocket | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const finalSegmentsRef = useRef<string[]>([]);
  const lastFinalSegmentRef = useRef<string>("");

  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [finalText, setFinalText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [websocketStatus, setWebsocketStatus] = useState("idle");
  const [selectedMimeType, setSelectedMimeType] = useState("not selected");
  const [chunksSent, setChunksSent] = useState(0);
  const [lastDeepgramEvent, setLastDeepgramEvent] = useState("none");

  const statusLabel = useMemo(() => {
    switch (status) {
      case "connecting":
        return "Connecting";
      case "live":
        return "Live";
      case "stopping":
        return "Stopping";
      case "error":
        return "Error";
      default:
        return "Idle";
    }
  }, [status]);

  useEffect(() => {
    return () => {
      stopMediaTracks();
      closeSocket();
    };
  }, []);

  function stopMediaTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  function closeSocket() {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.close();
    }

    socketRef.current = null;
  }

  function resetTranscript() {
    finalSegmentsRef.current = [];
    lastFinalSegmentRef.current = "";
    setFinalText("");
    setInterimText("");
    setLocalError(null);
  }

  function getSupportedMimeType() {
    return (
      MEDIA_RECORDER_MIME_TYPES.find((mimeType) =>
        MediaRecorder.isTypeSupported(mimeType),
      ) ?? ""
    );
  }

  function handleDeepgramMessage(event: MessageEvent<string>) {
    let data: DeepgramLiveMessage;

    try {
      data = JSON.parse(event.data) as DeepgramLiveMessage;
    } catch (error) {
      console.error("Deepgram live message parse failed", error);
      setLastDeepgramEvent("parse-error");
      return;
    }

    setLastDeepgramEvent(data.type || "transcript");

    if (data.type === "Error") {
      const message = data.message || data.error || "Deepgram live error.";
      setLocalError(message);
      onError(message);
      setStatus("error");
      return;
    }

    const transcript =
      data.channel?.alternatives?.[0]?.transcript?.trim() ?? "";

    if (!transcript) {
      return;
    }

    if (data.is_final) {
      if (transcript && transcript !== lastFinalSegmentRef.current) {
        finalSegmentsRef.current = [...finalSegmentsRef.current, transcript];
        lastFinalSegmentRef.current = transcript;
        setFinalText(finalSegmentsRef.current.join(" "));
      }

      setInterimText("");
      return;
    }

    setInterimText(transcript);
  }

  async function startLiveTranscription() {
    setStatus("connecting");
    setLocalError(null);
    resetTranscript();

    if (!navigator.mediaDevices?.getUserMedia) {
      const message = "This browser does not support microphone recording.";
      setLocalError(message);
      onError(message);
      setStatus("error");
      return;
    }

    if (!window.MediaRecorder) {
      const message = "This browser does not support MediaRecorder.";
      setLocalError(message);
      onError(message);
      setStatus("error");
      return;
    }

    const mimeType = getSupportedMimeType();

    if (!mimeType) {
      const message = "This browser cannot record WebM audio for live streaming.";
      setLocalError(message);
      onError(message);
      setStatus("error");
      return;
    }

    try {
      setSelectedMimeType(mimeType);
      setChunksSent(0);
      setLastDeepgramEvent("none");
      setWebsocketStatus("connecting");

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const token = await requestTemporaryToken();
      const socket = new WebSocket(LIVE_DEEPGRAM_URL, ["bearer", token]);

      streamRef.current = stream;
      socketRef.current = socket;

      socket.onopen = () => {
        setWebsocketStatus("open");

        const recorder = new MediaRecorder(stream, {
          mimeType,
        });

        recorder.ondataavailable = (event) => {
          if (
            event.data.size > 0 &&
            socket.readyState === WebSocket.OPEN
          ) {
            socket.send(event.data);
            setChunksSent((currentCount) => currentCount + 1);
          }
        };

        recorder.onerror = (event) => {
          const message = "Live recording failed. Please try again.";
          console.error("MediaRecorder live error", event);
          setLocalError(message);
          onError(message);
          stopLiveTranscription();
        };

        recorderRef.current = recorder;
        recorder.start(250);
        setStatus("live");
      };

      socket.onmessage = handleDeepgramMessage;

      socket.onerror = (event) => {
        const message = "Deepgram live WebSocket connection failed.";
        console.error("Deepgram live WebSocket error", event);
        setLocalError(message);
        onError(message);
        stopMediaTracks();
        setWebsocketStatus("error");
        setLastDeepgramEvent("websocket-error");
        setStatus("error");
      };

      socket.onclose = (event) => {
        stopMediaTracks();
        recorderRef.current = null;
        socketRef.current = null;
        setWebsocketStatus(`closed ${event.code}`);

        setStatus((currentStatus) =>
          currentStatus === "stopping" || currentStatus === "live"
            ? "idle"
            : currentStatus,
        );
      };
    } catch (error) {
      stopMediaTracks();
      closeSocket();

      const message =
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Microphone permission was denied."
          : error instanceof Error
            ? error.message
            : "Could not start live transcription.";

      setLocalError(message);
      onError(message);
      setWebsocketStatus("error");
      setLastDeepgramEvent(message);
      setStatus("error");
    }
  }

  function stopLiveTranscription() {
    setStatus("stopping");
    setInterimText("");

    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }

    stopMediaTracks();

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: "CloseStream" }));
      window.setTimeout(() => {
        if (socketRef.current?.readyState === WebSocket.OPEN) {
          socketRef.current.close();
        }
      }, 250);
      return;
    }

    closeSocket();
    setStatus("idle");
  }

  async function saveTranscript() {
    const text = finalText.trim();

    if (!text) {
      const message = "There is no live transcript to save yet.";
      setLocalError(message);
      onError(message);
      return;
    }

    setIsSaving(true);
    setLocalError(null);

    try {
      const response = await fetch("/api/transcriptions/live", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text,
          provider: "deepgram",
          model: "nova-3-live",
        }),
      });
      const data = (await response.json()) as SaveResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.success ? "Save failed." : data.error);
      }

      onSaved(data.transcription);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to save live transcription.";
      setLocalError(message);
      onError(message);
    } finally {
      setIsSaving(false);
    }
  }

  const hasFinalText = finalText.trim().length > 0;
  const isActive = status === "connecting" || status === "live";

  return (
    <section className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-2xl shadow-emerald-900/10">
      <div className="border-b border-emerald-100 bg-[linear-gradient(135deg,#022c22,#064e3b_45%,#0f172a)] p-5 text-white sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200">
            Live Transcription
          </p>
            <h2 className="mt-2 text-3xl font-semibold">
            Speak and see text appear
          </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-emerald-50/80">
            Stream microphone audio directly to Deepgram with automatic
            English, Hindi, and Hinglish support. Only the final transcript is
            saved.
          </p>
        </div>
          <span className="w-fit rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-50">
            Premium mode
        </span>
        </div>
      </div>

      <div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
          <p className="text-sm font-semibold text-zinc-950">Status</p>
          <div className="mt-3 flex items-center gap-3">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                status === "live"
                  ? "bg-red-600"
                  : status === "error"
                    ? "bg-amber-600"
                    : "bg-zinc-400"
              }`}
            />
            <span className="text-sm font-medium text-zinc-700">
              {statusLabel}
            </span>
          </div>

          <div className="mt-5 flex flex-col gap-3">
            {isActive ? (
              <button
                type="button"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-red-600 px-4 text-sm font-semibold text-white shadow-lg shadow-red-600/15 transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-600/20 disabled:cursor-not-allowed disabled:bg-red-300"
                onClick={stopLiveTranscription}
              >
                Stop Live
              </button>
            ) : (
              <button
                type="button"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-zinc-950 px-4 text-sm font-semibold text-white shadow-lg shadow-zinc-900/15 transition hover:bg-zinc-800 focus:outline-none focus:ring-4 focus:ring-zinc-950/15 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600 disabled:shadow-none"
                onClick={startLiveTranscription}
                disabled={status === "stopping" || isSaving}
              >
                Start Live Transcription
              </button>
            )}

            <button
              type="button"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-800 shadow-sm transition hover:border-zinc-400 hover:bg-zinc-50 focus:outline-none focus:ring-4 focus:ring-zinc-400/15 disabled:cursor-not-allowed disabled:opacity-55"
              onClick={resetTranscript}
              disabled={isActive || isSaving || (!hasFinalText && !interimText)}
            >
              Clear
            </button>

            <button
              type="button"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-emerald-700 bg-emerald-700 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-700/15 transition hover:bg-emerald-800 focus:outline-none focus:ring-4 focus:ring-emerald-700/15 disabled:cursor-not-allowed disabled:border-zinc-300 disabled:bg-zinc-300 disabled:text-zinc-600 disabled:shadow-none"
              onClick={saveTranscript}
              disabled={isActive || !hasFinalText || isSaving}
            >
              {isSaving ? "Saving..." : "Save Transcript"}
            </button>
          </div>

          <div className="mt-5 rounded-2xl border border-zinc-200/80 bg-white/70 p-3 text-[11px] leading-5 text-zinc-500">
            <p className="mb-1 font-semibold uppercase tracking-wide text-zinc-400">
              Debug
            </p>
            <p>
              <span className="font-semibold text-zinc-600">Socket:</span>{" "}
              {websocketStatus}
            </p>
            <p>
              <span className="font-semibold text-zinc-600">MIME:</span>{" "}
              {selectedMimeType}
            </p>
            <p>
              <span className="font-semibold text-zinc-600">Chunks sent:</span>{" "}
              {chunksSent}
            </p>
            <p>
              <span className="font-semibold text-zinc-600">Last event:</span>{" "}
              {lastDeepgramEvent}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-sm font-semibold text-zinc-950">
                Final transcript
              </p>
              <div className="mt-2 min-h-36 whitespace-pre-wrap rounded-2xl border border-zinc-200 bg-white p-4 text-sm leading-6 text-zinc-800 shadow-sm">
                {finalText || (
                  <span className="text-zinc-500">
                    Final live transcript will appear here as Deepgram confirms
                    speech segments.
                  </span>
                )}
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-zinc-950">
                Live preview
              </p>
              <p className="mt-1 text-xs leading-5 text-zinc-500">
                This is a temporary preview and may change while you speak.
              </p>
              <div className="mt-2 min-h-16 rounded-2xl border border-dashed border-zinc-300 bg-white p-4 text-sm leading-6 text-zinc-500">
                {interimText ||
                  "Partial words appear here while speaking. They are not saved."}
              </div>
            </div>
          </div>

          {localError ? (
            <p className="mt-4 text-sm font-semibold text-red-700">
              {localError}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
