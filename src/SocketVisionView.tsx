import React, { useEffect, useRef } from 'react';

export interface SocketVisionViewProps {
    url: string;
    width?: number;
    height?: number;
    className?: string;
    onMetadata?: (data: any) => void;
}

export const SocketVisionView: React.FC<SocketVisionViewProps> = ({
    url,
    width = 640,
    height = 480,
    className,
    onMetadata,
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const wsRef = useRef<WebSocket | null>(null);

    useEffect(() => {
        const ws = new WebSocket(url);
        wsRef.current = ws;
        ws.binaryType = 'arraybuffer';

        ws.onopen = () => {
            console.log('SocketVision: Connected to', url);
        };

        ws.onmessage = async (event) => {
            const arrayBuffer = event.data as ArrayBuffer;
            const view = new DataView(arrayBuffer);

            if (view.byteLength === 0) return;

            const header = view.getUint8(0);
            const payload = arrayBuffer.slice(1);

            if (header === 0x01) {
                // Video Frame (JPEG)
                const blob = new Blob([payload], { type: 'image/jpeg' });
                try {
                    const bitmap = await createImageBitmap(blob);
                    const canvas = canvasRef.current;
                    if (canvas) {
                        const ctx = canvas.getContext('2d');
                        if (ctx) {
                            // Draw image to cover canvas or fit? We assume fit for now, or direct draw.
                            // To ensure correct sizing, we can resize canvas to match bitmap if not fixed.
                            // For performance, we assume canvas size is fixed by props.
                            ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
                        }
                    }
                    // Explicitly close bitmap to free memory? JS GC usually handles it but high freq...
                    bitmap.close();
                } catch (e) {
                    console.error("Frame render error:", e);
                }
            } else if (header === 0x02) {
                // JSON Metadata
                if (onMetadata) {
                    try {
                        const text = new TextDecoder().decode(payload);
                        const data = JSON.parse(text);
                        onMetadata(data);
                    } catch (e) {
                        console.error("Metadata parse error:", e);
                    }
                }
            }
        };

        ws.onclose = () => {
            console.log('SocketVision: Disconnected');
        };

        return () => {
            ws.close();
        };
    }, [url, onMetadata]); // Re-connect if URL changes

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;

        const message = {
            type: 'click',
            x: Math.max(0, Math.min(1, x)),
            y: Math.max(0, Math.min(1, y)),
            timestamp: Date.now()
        };

        wsRef.current.send(JSON.stringify(message));
    };

    return (
        <canvas
            ref={canvasRef}
            width={width}
            height={height}
            className={className}
            onPointerDown={handlePointerDown}
            style={{ cursor: 'crosshair', display: 'block', backgroundColor: '#000' }}
        />
    );
};
