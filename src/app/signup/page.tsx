import Link from "next/link";

import { AuthForm } from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,#d1fae5_0%,transparent_30%),linear-gradient(135deg,#f8fafc_0%,#eef2ff_48%,#ecfdf5_100%)] px-4 py-8 text-zinc-950 sm:px-6 lg:px-8">
      <section className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl overflow-hidden rounded-[2rem] border border-white/70 bg-white/75 shadow-2xl shadow-zinc-900/10 backdrop-blur lg:grid-cols-[1.05fr_0.95fr]">
        <div className="relative flex flex-col justify-between bg-zinc-950 p-8 text-white sm:p-10">
          <div className="absolute inset-x-0 top-0 h-48 bg-[linear-gradient(90deg,rgba(16,185,129,0.22),rgba(99,102,241,0.18),transparent)]" />
          <div className="relative">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-300">
              Sonetto
            </p>
            <h1 className="mt-6 max-w-xl text-4xl font-semibold leading-tight sm:text-5xl">
              Build your personal transcript library.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-zinc-300">
              Upload, record, or transcribe live speech in English, Hindi, and
              Hinglish.
            </p>
          </div>

          <div className="relative mt-10 grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {["Upload audio", "Record clips", "Stream live"].map((item) => (
              <div
                key={item}
                className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-sm"
              >
                <p className="text-sm font-semibold text-white">{item}</p>
                <p className="mt-2 text-xs leading-5 text-zinc-400">
                  Save multilingual transcripts with Supabase sessions.
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center p-6 sm:p-10">
          <section className="w-full max-w-md rounded-[1.75rem] border border-zinc-200 bg-white p-6 shadow-xl shadow-zinc-200/70 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Create workspace
            </p>
            <h2 className="mt-3 text-3xl font-semibold text-zinc-950">
              Create your account
            </h2>
            <p className="mt-2 text-sm leading-6 text-zinc-600">
              Use Supabase Auth to keep your transcription history private.
            </p>

            <AuthForm mode="signup" />

            <p className="mt-6 text-center text-sm text-zinc-600">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-emerald-700 underline-offset-4 hover:underline"
              >
                Log in
              </Link>
            </p>
          </section>
        </div>
      </section>
    </main>
  );
}
