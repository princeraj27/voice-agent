import { useState, useRef, useCallback, useEffect } from 'react';

const SILENCE_THRESHOLD = 15;    // audio level below this = silence
const SILENCE_DURATION = 1500;   // ms of silence before auto-sending
const MIN_RECORDING_MS = 500;    // minimum recording length to send

export const useRecorder = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [audioLevel, setAudioLevel] = useState(0);

    const mediaRecorder = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const animationFrameRef = useRef<number | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const onCompleteRef = useRef<((blob: Blob) => void) | null>(null);
    const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
    const recordingStartTime = useRef<number>(0);
    const hasSpeechRef = useRef(false);

    const clearSilenceTimer = useCallback(() => {
        if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
        }
    }, []);

    // Check if browser TTS is currently speaking (avoid feedback loop)
    const isBrowserSpeaking = useCallback((): boolean => {
        return typeof window !== 'undefined' &&
            'speechSynthesis' in window &&
            window.speechSynthesis.speaking;
    }, []);

    const finishSegment = useCallback(() => {
        clearSilenceTimer();
        if (mediaRecorder.current && mediaRecorder.current.state === 'recording') {
            mediaRecorder.current.stop();
            setIsRecording(false);
        }
    }, [clearSilenceTimer]);

    const startSegment = useCallback(() => {
        const stream = streamRef.current;
        if (!stream || !stream.active) return;

        // Don't start a new recording segment while TTS is speaking
        if (isBrowserSpeaking()) return;

        chunksRef.current = [];
        hasSpeechRef.current = false;
        recordingStartTime.current = Date.now();

        const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
        mediaRecorder.current = recorder;

        recorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                chunksRef.current.push(event.data);
            }
        };

        recorder.onstop = () => {
            const elapsed = Date.now() - recordingStartTime.current;
            const blob = new Blob(chunksRef.current, { type: 'audio/webm' });

            if (onCompleteRef.current && blob.size > 0 && elapsed >= MIN_RECORDING_MS && hasSpeechRef.current) {
                onCompleteRef.current(blob);
            }
            chunksRef.current = [];
        };

        recorder.start(250);
        setIsRecording(true);
    }, [isBrowserSpeaking]);

    const startListening = useCallback(async (onComplete: (blob: Blob) => void) => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;
            onCompleteRef.current = onComplete;

            const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
            audioContextRef.current = audioContext;
            const source = audioContext.createMediaStreamSource(stream);
            const analyser = audioContext.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            analyserRef.current = analyser;

            const dataArray = new Uint8Array(analyser.frequencyBinCount);

            const checkLevel = () => {
                analyser.getByteFrequencyData(dataArray);
                const avg = dataArray.reduce((a, b) => a + b) / dataArray.length;
                setAudioLevel(avg);

                // SKIP VAD entirely while browser TTS is speaking
                // This prevents recording the AI's voice output
                if (isBrowserSpeaking()) {
                    // If we were recording, stop it to discard TTS audio
                    if (mediaRecorder.current?.state === 'recording') {
                        clearSilenceTimer();
                        hasSpeechRef.current = false; // mark as no real speech
                        mediaRecorder.current.stop();
                        setIsRecording(false);
                    }
                    animationFrameRef.current = requestAnimationFrame(checkLevel);
                    return;
                }

                // Voice Activity Detection
                if (avg > SILENCE_THRESHOLD) {
                    hasSpeechRef.current = true;
                    clearSilenceTimer();

                    if (mediaRecorder.current?.state !== 'recording') {
                        startSegment();
                    }
                } else if (mediaRecorder.current?.state === 'recording' && hasSpeechRef.current) {
                    if (!silenceTimerRef.current) {
                        silenceTimerRef.current = setTimeout(() => {
                            finishSegment();
                        }, SILENCE_DURATION);
                    }
                }

                animationFrameRef.current = requestAnimationFrame(checkLevel);
            };
            checkLevel();

            setIsListening(true);
        } catch (error) {
            console.error("Error accessing microphone:", error);
        }
    }, [clearSilenceTimer, startSegment, finishSegment, isBrowserSpeaking]);

    const stopListening = useCallback(() => {
        clearSilenceTimer();

        if (mediaRecorder.current && mediaRecorder.current.state !== 'inactive') {
            mediaRecorder.current.stop();
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }
        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }

        setIsRecording(false);
        setIsListening(false);
        setAudioLevel(0);
    }, [clearSilenceTimer]);

    useEffect(() => {
        return () => {
            stopListening();
        };
    }, [stopListening]);

    return { isRecording, isListening, startListening, stopListening, audioLevel };
};
