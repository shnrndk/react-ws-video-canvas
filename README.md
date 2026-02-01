# Socket Vision Bridge

A high-performance bridge library connecting **Python OpenCV** to **React** using Binary WebSockets.
This project consists of two published packages that work together to stream low-latency video and handle two-way data events (like clicks).

## 📦 Packages

### 1. Python Backend (`cv-ws-streamer`)
A FastAPI-ready library to stream OpenCV frames via binary WebSockets.

- **PyPI Code**: [`cv-ws-streamer`](https://pypi.org/project/cv-ws-streamer/)
- **Installation**:
  ```bash
  pip install cv-ws-streamer
  ```

### 2. React Frontend (`react-ws-video-canvas`)
A specialized React canvas component to render the binary stream efficiently.

- **NPM Package**: [`react-ws-video-canvas`](https://www.npmjs.com/package/react-ws-video-canvas)
- **Installation**:
  ```bash
  npm install react-ws-video-canvas
  ```

---

## 🚀 Quick Usage

### Python Server (FastAPI)

```python
from fastapi import FastAPI, WebSocket
from cv_ws_streamer.core import Streamer
import cv2
import asyncio

app = FastAPI()
# Initialize streamer with JPEG quality (1-100)
streamer = Streamer(jpeg_quality=70)

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await streamer.connect(websocket)

# Example video loop (run this in a background task)
async def video_loop():
    cap = cv2.VideoCapture(0)
    while True:
        ret, frame = cap.read()
        if ret:
            # Stream the frame (automatically encoded to JPEG)
            await streamer.send_frame(frame)
        await asyncio.sleep(0.033) # ~30 FPS
```

### React Client

```tsx
import { SocketVisionView } from 'react-ws-video-canvas';

function App() {
  const handleMetadata = (data) => {
    console.log("Received data from server:", data);
  };

  return (
    <SocketVisionView 
      url="ws://localhost:8000/ws" 
      width={640} 
      height={480}
      onMetadata={handleMetadata} // Optional callback
    />
  );
}
```

---

## 🎮 Running the Demo

This repository includes a full demo of Canny Edge Detection streaming.

### 1. Start Support Backend
```bash
cd demo
# Create venv if needed
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
# If developing locally, install the backend package in editable mode:
# pip install -e ../backend

# Run server
python app.py
```

### 2. Start Frontend
```bash
cd demo/frontend
npm install
npm run dev
```

Visit `http://localhost:5173` (or port shown) to see the live stream. Click on the video to see coordinate events sent back to the Python server.
