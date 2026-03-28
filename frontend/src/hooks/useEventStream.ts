import { useEffect, useRef } from 'react';
import { useAuth } from '@clerk/clerk-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

type EventType = 'pipeline.updated' | 'deployment.updated';

/**
 * useEventStream
 *
 * Connects to the SSE /api/events endpoint and calls onEvent on each server-sent event.
 * Uses an AbortController so the connection is properly cancelled on unmount.
 * The onEvent callback is stored in a ref to avoid triggering reconnects on re-render.
 */
export const useEventStream = (onEvent: (type: EventType, payload: any) => void) => {
    const { getToken, isLoaded, isSignedIn } = useAuth();
    // Store callback in ref to avoid reconnecting when the parent re-renders
    const onEventRef = useRef(onEvent);
    onEventRef.current = onEvent;

    useEffect(() => {
        if (!isLoaded || !isSignedIn) return;

        const controller = new AbortController();

        const connectStream = async () => {
            try {
                const token = await getToken();
                if (!token) return;

                const response = await fetch(`${API_BASE_URL}/api/events`, {
                    headers: { Authorization: `Bearer ${token}` },
                    signal: controller.signal,
                });

                if (!response.ok || !response.body) return;

                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let buffer = '';

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split('\n\n');
                    // Keep last incomplete chunk as buffer
                    buffer = lines.pop() || '';

                    for (const eventStr of lines) {
                        const eventMatch = eventStr.match(/event:\s*(.+)/);
                        const dataMatch  = eventStr.match(/data:\s*(.+)/);

                        if (eventMatch && dataMatch) {
                            const type = eventMatch[1].trim() as EventType;
                            try {
                                const payload = JSON.parse(dataMatch[1].trim());
                                onEventRef.current(type, payload);
                            } catch {
                                // Ignore malformed payloads
                            }
                        }
                    }
                }
            } catch (err: any) {
                if (err?.name === 'AbortError') return; // Clean disconnection
                console.warn('SSE connection dropped, will not auto-reconnect:', err?.message);
            }
        };

        connectStream();

        return () => {
            controller.abort();
        };
    }, [isLoaded, isSignedIn, getToken]); // onEvent intentionally omitted — using ref instead
};
