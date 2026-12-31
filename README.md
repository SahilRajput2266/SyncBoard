# ⚡ SyncBoard

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=1,12,24,30&height=180&section=header&text=SyncBoard&fontSize=50&fontColor=38BDF8&animation=fadeIn&fontAlignY=38&desc=Real-Time%20Multiplayer%20Collaborative%20Whiteboard%20Mesh&descAlignY=58&descSize=18" width="100%" alt="SyncBoard Banner" />

<p align="center">
  <strong>High-Velocity Real-Time Collaborative Whiteboard with Multiplayer Cursors, Quadratic Path Smoothing & WebSocket Room Synchronization.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Transport-WebSockets_%2F_Socket.io-010101?style=for-the-badge&logo=socketdotio&logoColor=white" />
  <img src="https://img.shields.io/badge/Engine-HTML5_Canvas_API-E34F26?style=for-the-badge&logo=html5&logoColor=white" />
  <img src="https://img.shields.io/badge/Backend-Node.js_%26_Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/License-MIT-38BDF8?style=for-the-badge" />
</p>

<p align="center">
  <a href="#-key-features">Key Features</a> &bull;
  <a href="#-system-architecture">Architecture</a> &bull;
  <a href="#-quick-start">Quick Start</a> &bull;
  <a href="#-keyboard-shortcuts">Shortcuts</a> &bull;
  <a href="#-deployment">Deployment</a>
</p>

</div>

---

## 🌟 Overview

**SyncBoard** is an ultra-responsive, distributed collaborative canvas engineered for digital whiteboarding, system architecture mapping, and real-time multiplayer sketching. 

Unlike traditional static drawing tools, SyncBoard establishes a synchronous **WebSocket mesh** across all connected peers in an active room. Every brush stroke, vector shape, and cursor coordinate is transmitted with sub-10ms edge latency while maintaining an immutable in-memory drawing history stack for instant peer re-synchronization.

---

## 🚀 Key Features

* **👥 Real-Time Multiplayer Cursors:** Broadcasts live peer pointers with custom assigned colors and name tags across rooms without blocking UI threads.
* **🎨 Quadratic Path Interpolation:** Freehand strokes are dynamically interpolated with quadratic Bezier curves for buttery-smooth vector strokes (zero jagged canvas lines).
* **📐 Geometric Shapes & Primitives:** Instant creation of Rectangles, Circles/Ellipses, Straight Lines, Vector Directional Arrows, and Text Annotations.
* **🗂️ Zero-Config Room Routing:** Open any room by appending `?room=your-room-id` to the URL. Perfect for sprint retrospectives, team brainstorms, and pair-programming reviews.
* **💎 Obsidian Glassmorphic UI:** Built with translucent frosted glass panels, responsive floating toolbar, luxury color palette presets, and 1-click Dark/Light mode toggle.
* **↩️ Distributed Undo & Clear Safety:** Synchronous state history undo (`Ctrl + Z`) and complete board clear with peer broadcast notifications.
* **💾 High-Res Snapshot Export:** Export the entire collaborative canvas into clean 300DPI PNG images with a single click.

---

## 🏗️ System Architecture

```
┌────────────────────────────────────────────────────────┐
│                   Collaborator Browser                 │
│  [HTML5 Canvas]  <--->  [Vector Engine]  <---> [UI Dock]│
└───────────────────────────┬────────────────────────────┘
                            │
              (Bi-directional WebSockets)
                            │
┌───────────────────────────▼────────────────────────────┐
│              SyncBoard Node.js Server                  │
│                                                        │
│  ┌──────────────────┐           ┌──────────────────┐  │
│  │ Room Manager     │           │ Cursor Streamer  │  │
│  │ (State & History)│           │ (30Hz Throttled) │  │
│  └──────────────────┘           └──────────────────┘  │
│                            ▲                           │
└────────────────────────────┼───────────────────────────┘
                             │
┌────────────────────────────▼───────────────────────────┐
│               Peer Collaborator Client                 │
│         (Instant Re-render & History Sync)             │
└────────────────────────────────────────────────────────┘
```

---

## ⚡ Quick Start

### 1. Clone & Install
```bash
git clone https://github.com/SahilRajput2266/SyncBoard.git
cd SyncBoard
npm install
```

### 2. Run Locally
```bash
npm start
```

Open your browser and navigate to:
```
http://localhost:5000
```

To test multiplayer collaboration, open **two separate browser windows** side-by-side or share your local IP / ngrok link!

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Tool / Action |
| :--- | :--- |
| **`P`** | Freehand Pen Brush |
| **`E`** | Precision Eraser |
| **`R`** | Rectangle Shape |
| **`C`** | Circle / Ellipse Shape |
| **`A`** | Directional Vector Arrow |
| **`T`** | Text Note Annotation |
| **`Ctrl + Z`** / **`Cmd + Z`** | Undo Last Canvas Action |

---

## 🌐 1-Click Deployment

SyncBoard is fully self-contained (Node.js + Express serving the static assets):

* **Render / Railway / Heroku:** Connect your repository and select `npm start` as start command.
* **Docker Support:**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

---

## 👨‍💻 Author

**Sahil Chauhan (Sahil Rajput)**
* Website: [sahilchauhan.dev](https://www.sahilchauhan.dev)
* GitHub: [@SahilRajput2266](https://github.com/SahilRajput2266)
* Email: [sahilrajput6244@gmail.com](mailto:sahilrajput6244@gmail.com)
* LinkedIn: [Sahil Chauhan](https://www.linkedin.com/in/sahil-chauhan-6bb687237)

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
