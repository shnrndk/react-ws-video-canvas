import React, { useState } from 'react'
import { SocketVisionView } from 'react-ws-video-canvas'

function App() {
    const [lastClick, setLastClick] = useState<{ x: number, y: number } | null>(null)
    const [serverMessage, setServerMessage] = useState<string>("")

    const handleMetadata = (data: any) => {
        console.log("Metadata received:", data)
        if (data.status === 'clicked') {
            setServerMessage(`Server confirmed click at: ${data.coords[0].toFixed(2)}, ${data.coords[1].toFixed(2)}`)
        }
    }

    return (
        <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
            <h1>Socket Vision Demo</h1>
            <p>Canny Edge Detection Stream via Binary WebSockets</p>

            <div style={{ border: '2px solid #333', display: 'inline-block' }}>
                <SocketVisionView
                    url="ws://localhost:8000/ws"
                    width={640}
                    height={480}
                    onMetadata={handleMetadata}
                />
            </div>

            <div style={{ marginTop: 20 }}>
                <h3>Status Logs:</h3>
                <p>{serverMessage || "Click on the video to test interaction..."}</p>
            </div>
        </div>
    )
}

export default App
