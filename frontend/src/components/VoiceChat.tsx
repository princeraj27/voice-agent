"use client";

import React, { useEffect, useRef } from 'react';
import { useRecorder } from '@/hooks/useRecorder';
import { useWebSocket } from '@/hooks/useWebSocket';
import { Mic, MicOff, Activity, User, Bot, Loader2 } from 'lucide-react';
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export default function VoiceChat() {
    const { isRecording, isListening, startListening, stopListening, audioLevel } = useRecorder();
    const { messages, status, isProcessing, sendAudio } = useWebSocket(
        `${process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8001'}/ws`
    );
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isProcessing]);

    const toggleListening = () => {
        if (isListening) {
            stopListening();
        } else {
            startListening((blob) => {
                sendAudio(blob);
            });
        }
    };

    return (
        <div className="w-full max-w-2xl h-[600px] flex flex-col rounded-2xl glass-card border border-white/10 text-white relative overflow-hidden">
            {/* Fixed Header */}
            <div className="shrink-0 px-5 py-4 border-b border-white/5 bg-black/30 backdrop-blur-xl z-10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-600/20 flex items-center justify-center border border-blue-500/30 shadow-[0_0_15px_rgba(37,99,235,0.2)]">
                        <Activity className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                        <h2 className="font-medium text-lg tracking-tight">AI Voice Assistant</h2>
                        <p className="text-xs text-gray-400">Powered by RAG &amp; Groq</p>
                    </div>
                </div>
                <Badge variant="outline" className={cn(
                    "backdrop-blur-md px-2 py-0.5 text-xs font-mono tracking-wider transition-colors",
                    status === 'connected' ? "border-green-500/50 text-green-400 bg-green-500/10" :
                        status === 'connecting' ? "border-yellow-500/50 text-yellow-400 bg-yellow-500/10 animate-pulse" :
                            "border-red-500/50 text-red-400 bg-red-500/10"
                )}>
                    <div className={cn("w-1.5 h-1.5 rounded-full mr-2",
                        status === 'connected' ? "bg-green-400" :
                            status === 'connecting' ? "bg-yellow-400" :
                                "bg-red-400"
                    )} />
                    {status.toUpperCase()}
                </Badge>
            </div>

            {/* Scrollable Chat Area */}
            <div
                ref={scrollContainerRef}
                className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth"
                style={{ minHeight: 0 }}
            >
                {messages.length === 0 && !isListening && (
                    <div className="flex flex-col items-center justify-center text-center text-gray-500 mt-20">
                        <Bot className="w-12 h-12 mb-4 opacity-20" />
                        <p>No messages yet.</p>
                        <p className="text-sm">Tap the mic to start a conversation.</p>
                    </div>
                )}

                {messages.length === 0 && isListening && !isProcessing && (
                    <div className="flex flex-col items-center justify-center text-center text-gray-400 mt-20">
                        <Activity className="w-12 h-12 mb-4 opacity-30 animate-pulse" />
                        <p>Listening...</p>
                        <p className="text-sm">Speak naturally. I&apos;ll respond when you pause.</p>
                    </div>
                )}

                {messages.map((msg, index) => (
                    <div key={index} className={cn(
                        "flex gap-3 max-w-[85%]",
                        msg.type === 'response' ? "" :
                            msg.type === 'error' ? "" :
                                "ml-auto flex-row-reverse"
                    )}>
                        <div className={cn(
                            "w-8 h-8 rounded-full flex items-center justify-center shrink-0 border",
                            msg.type === 'response' ? "bg-blue-600/20 border-blue-500/30 text-blue-400" :
                                msg.type === 'error' ? "bg-red-600/20 border-red-500/30 text-red-400" :
                                    "bg-purple-600/20 border-purple-500/30 text-purple-400"
                        )}>
                            {msg.type === 'response' ? <Bot size={14} /> :
                                msg.type === 'error' ? <Bot size={14} /> :
                                    <User size={14} />}
                        </div>
                        <div className={cn(
                            "p-3 rounded-2xl text-sm leading-relaxed",
                            msg.type === 'response' ? "bg-white/5 border border-white/10 rounded-tl-none" :
                                msg.type === 'error' ? "bg-red-500/10 border border-red-500/20 rounded-tl-none text-red-300" :
                                    "bg-purple-600/20 border border-purple-500/30 rounded-tr-none text-purple-100"
                        )}>
                            {msg.data}
                        </div>
                    </div>
                ))}

                {isProcessing && (
                    <div className="flex gap-3 max-w-[85%]">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 border bg-blue-600/20 border-blue-500/30 text-blue-400">
                            <Loader2 size={14} className="animate-spin" />
                        </div>
                        <div className="p-3 rounded-2xl rounded-tl-none bg-white/5 border border-white/10 text-sm text-gray-400">
                            <span className="animate-pulse">Thinking...</span>
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Fixed Footer */}
            <div className="shrink-0 p-4 border-t border-white/5 bg-black/20 backdrop-blur-lg">
                <div className="w-full flex flex-col items-center gap-3">
                    {/* Audio Visualizer */}
                    <div className="h-6 flex items-center justify-center gap-1 w-full max-w-[180px]">
                        {isListening && Array.from({ length: 12 }).map((_, i) => (
                            <div
                                key={i}
                                className={cn(
                                    "w-1 rounded-full transition-all duration-75",
                                    isRecording
                                        ? "bg-gradient-to-t from-blue-500 to-purple-500"
                                        : "bg-gradient-to-t from-gray-600 to-gray-500"
                                )}
                                style={{
                                    height: `${Math.max(6, Math.min(100, audioLevel * 2.5 + (isRecording ? 8 : 4)))}%`,
                                    opacity: isRecording ? 0.9 : 0.3
                                }}
                            />
                        ))}
                    </div>

                    <Button
                        onClick={toggleListening}
                        disabled={status !== 'connected'}
                        size="lg"
                        className={cn(
                            "rounded-full w-16 h-16 shadow-[0_0_20px_rgba(0,0,0,0.5)] border transition-all duration-300",
                            isListening
                                ? isRecording
                                    ? "bg-red-500/20 hover:bg-red-500/30 text-red-400 border-red-500/50 scale-110 shadow-[0_0_30px_rgba(239,68,68,0.3)]"
                                    : "bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border-yellow-500/40 scale-105"
                                : "bg-white/10 hover:bg-white/20 text-white border-white/20 hover:border-white/40"
                        )}
                    >
                        {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                    </Button>
                    <p className="text-xs text-gray-500 font-mono tracking-widest uppercase">
                        {isListening
                            ? isRecording
                                ? "Speaking..."
                                : isProcessing
                                    ? "Processing..."
                                    : "Listening..."
                            : "Tap to Start"}
                    </p>
                </div>
            </div>
        </div>
    );
}
