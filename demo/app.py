import asyncio
import cv2
import uvicorn
from fastapi import FastAPI, WebSocket
import sys
import os

# Ensure we can import the local package
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

from cv_ws_streamer.core import Streamer

app = FastAPI()
streamer = Streamer(jpeg_quality=60)

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await streamer.connect(websocket)

@streamer.on_message
async def handle_client_message(data: dict):
    """Callback for messages processing from React."""
    if data.get('type') == 'click':
        x, y = data.get('x'), data.get('y')
        print(f"Click detected at: {x:.2f}, {y:.2f}")
        # Send confirmation back
        await streamer.send_data({"status": "clicked", "coords": [x, y]})

async def video_loop():
    """Captures video and streams frames."""
    cap = cv2.VideoCapture(0)
    
    # Check if camera opened successfully
    if not cap.isOpened():
        print("Error: Could not open video device.")
        return

    print("Starting video stream...")
    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                await asyncio.sleep(0.1)
                continue
                
            # Resize for performance improvement
            frame = cv2.resize(frame, (640, 480))
            
            # Canny Edge Detection
            edges = cv2.Canny(frame, 100, 200)
            
            # Convert back to BGR so it looks like a normal image (3 channels)
            # or just send grayscale. Streamer expects standard image formats.
            edges_bgr = cv2.cvtColor(edges, cv2.COLOR_GRAY2BGR)
            
            await streamer.send_frame(edges_bgr)
            
            # Control framerate (approx 30 fps)
            await asyncio.sleep(0.033)
    except asyncio.CancelledError:
        cap.release()
        print("Video loop stopped.")
    except Exception as e:
        print(f"Video loop error: {e}")
        cap.release()

@app.on_event("startup")
async def startup_event():
    # Start video loop in background
    asyncio.create_task(video_loop())

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
