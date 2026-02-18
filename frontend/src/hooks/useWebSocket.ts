import { useState, useEffect, useRef, useCallback } from 'react';

type Message = {
    type: 'transcript' | 'response' | 'status' | 'error';
    data: string;
};

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export const useWebSocket = (url: string) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [status, setStatus] = useState<ConnectionStatus>('disconnected');
    const [isProcessing, setIsProcessing] = useState(false);
    const socketRef = useRef<WebSocket | null>(null);
    const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const speak = useCallback((text: string) => {
        if ('speechSynthesis' in window) {
            // Cancel any ongoing speech
            window.speechSynthesis.cancel();

            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            utterance.volume = 1.0;

            // Try to pick a good English voice
            const voices = window.speechSynthesis.getVoices();
            const preferred = voices.find(
                (v) => v.lang.startsWith('en') && v.name.includes('Samantha')
            ) || voices.find((v) => v.lang.startsWith('en'));
            if (preferred) utterance.voice = preferred;

            utterance.onend = () => setIsProcessing(false);
            utterance.onerror = () => setIsProcessing(false);

            window.speechSynthesis.speak(utterance);
        } else {
            setIsProcessing(false);
        }
    }, []);

    const connect = useCallback(() => {
        if (socketRef.current?.readyState === WebSocket.OPEN) return;

        setStatus('connecting');
        const socket = new WebSocket(url);
        socketRef.current = socket;

        socket.onopen = () => {
            console.log('WebSocket connected');
            setStatus('connected');
            if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current);
                reconnectTimeoutRef.current = null;
            }
        };

        socket.onmessage = (event) => {
            if (typeof event.data === 'string') {
                const message: Message = JSON.parse(event.data);

                if (message.type === 'status') {
                    setIsProcessing(true);
                    // Don't add status messages to chat, just update state
                    return;
                }

                if (message.type === 'error') {
                    setIsProcessing(false);
                    setMessages((prev) => [...prev, message]);
                    return;
                }

                if (message.type === 'transcript') {
                    setMessages((prev) => [...prev, message]);
                    return;
                }

                if (message.type === 'response') {
                    setMessages((prev) => [...prev, message]);
                    // Speak the response using browser TTS
                    speak(message.data);
                    return;
                }
            }
        };

        socket.onclose = () => {
            console.log('WebSocket disconnected');
            setStatus('disconnected');
            reconnectTimeoutRef.current = setTimeout(() => {
                connect();
            }, 3000);
        };

        socket.onerror = (error) => {
            console.error('WebSocket error:', error);
            setStatus('error');
            socket.close();
        };
    }, [url, speak]);

    useEffect(() => {
        connect();

        // Load voices (needed on some browsers)
        if ('speechSynthesis' in window) {
            window.speechSynthesis.getVoices();
        }

        return () => {
            if (socketRef.current) {
                socketRef.current.close();
            }
            if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current);
            }
            if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel();
            }
        };
    }, [connect]);

    const sendMessage = useCallback((data: unknown) => {
        if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
            socketRef.current.send(JSON.stringify(data));
        }
    }, []);

    const sendAudio = useCallback((audioBlob: Blob) => {
        if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
            setIsProcessing(true);
            socketRef.current.send(audioBlob);
        }
    }, []);

    return { messages, status, isProcessing, sendMessage, sendAudio };
};
