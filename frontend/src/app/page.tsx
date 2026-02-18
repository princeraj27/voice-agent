"use client";

import VoiceChat from "@/components/VoiceChat";
import FileUploader from "@/components/FileUploader";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 md:p-24 bg-gradient-to-br from-zinc-950 via-slate-900 to-zinc-950 text-white relative overflow-hidden">
      {/* Ambient background effects */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[128px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[128px] pointer-events-none" />

      <div className="z-10 w-full max-w-5xl flex flex-col md:flex-row gap-8 items-start justify-center">
        <div className="w-full md:w-1/3 flex flex-col gap-6">
          <div>
            <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400 mb-2">Voice Agent</h1>
            <p className="text-gray-400 text-sm">Real-time RAG-powered assistant.</p>
          </div>

          <FileUploader />
        </div>

        <div className="w-full md:w-2/3">
          <VoiceChat />
        </div>
      </div>
    </main>
  );
}
