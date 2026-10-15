/**
 * SyncBoard - Client Application
 * Real-time Collaborative Whiteboard with Smooth Curve Drawing,
 * Vector Shapes, Remote Live Cursors, and WebSocket State Synchronization.
 */

(function () {
  'use strict';

  // --- 1. State & Setup ---
  const canvas = document.getElementById('paintCanvas');
  const ctx = canvas.getContext('2d');
  const cursorOverlay = document.getElementById('cursorOverlay');
  const elementCountEl = document.getElementById('canvasObjectCount');
  const roomDisplayEl = document.getElementById('currentRoomDisplay');
  const collaboratorsListEl = document.getElementById('collaboratorsList');
  const toastContainer = document.getElementById('toastContainer');

  // Room parameters from URL (?room=...)
  const urlParams = new URLSearchParams(window.location.search);
  const roomId = urlParams.get('room') || 'production-hub';
  roomDisplayEl.textContent = roomId;

  // Active Drawing Settings
  let currentTool = 'pen'; // 'pen', 'eraser', 'line', 'rectangle', 'circle', 'arrow', 'text'
  let currentColor = '#38BDF8';
  let currentSize = 3;
  let isDrawing = false;
  let startX = 0;
  let startY = 0;
  let currentStroke = []; // points for freehand smoothing

  // Complete In-Memory Canvas History
  let drawingElements = [];
  let peerCursors = new Map(); // socketId -> DOM element

  // --- 2. WebSocket Connection ---
  const socket = io();

  socket.on('connect', () => {
    socket.emit('room:join', { roomId });
    showToast('Connected to collaboration mesh ✨');
  });

  socket.on('history:init', ({ history, user }) => {
    drawingElements = history || [];
    renderAll();
    updateMetrics();
  });

  socket.on('history:sync', (history) => {
    drawingElements = history || [];
    renderAll();
    updateMetrics();
  });

  socket.on('draw:action', (action) => {
    drawingElements.push(action);
    drawSingleElement(action);
    updateMetrics();
  });

  socket.on('board:clear', () => {
    drawingElements = [];
    renderAll();
    updateMetrics();
    showToast('Canvas was cleared by a collaborator');
  });

  socket.on('users:update', (users) => {
    renderCollaborators(users);
  });

  socket.on('cursor:update', (peer) => {
    updateRemoteCursor(peer);
  });

  socket.on('cursor:remove', (peerId) => {
    if (peerCursors.has(peerId)) {
      peerCursors.get(peerId).remove();
      peerCursors.delete(peerId);
    }
  });

  // --- 3. High-DPI Canvas Resizing ---
  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    ctx.scale(dpr, dpr);
    renderAll();
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // --- 4. Drawing Engine & Vector Rendering ---
  function renderAll() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const elem of drawingElements) {
      drawSingleElement(elem);
    }
  }

  function drawSingleElement(elem) {
    ctx.save();
    ctx.strokeStyle = elem.color;
    ctx.fillStyle = elem.color;
    ctx.lineWidth = elem.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (elem.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = elem.size * 3;
    } else {
      ctx.globalCompositeOperation = 'source-over';
    }

    if (elem.tool === 'pen' || elem.tool === 'eraser') {
      if (!elem.points || elem.points.length < 2) {
        ctx.restore();
        return;
      }
      ctx.beginPath();
      ctx.moveTo(elem.points[0].x, elem.points[0].y);

      // Quadratic Curve Interpolation for Ultra-Smooth Curves
      for (let i = 1; i < elem.points.length - 1; i++) {
        const xc = (elem.points[i].x + elem.points[i + 1].x) / 2;
        const yc = (elem.points[i].y + elem.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(elem.points[i].x, elem.points[i].y, xc, yc);
      }
      ctx.lineTo(elem.points[elem.points.length - 1].x, elem.points[elem.points.length - 1].y);
      ctx.stroke();

    } else if (elem.tool === 'line') {
      ctx.beginPath();
      ctx.moveTo(elem.x1, elem.y1);
      ctx.lineTo(elem.x2, elem.y2);
      ctx.stroke();

    } else if (elem.tool === 'rectangle') {
      ctx.beginPath();
      const x = Math.min(elem.x1, elem.x2);
      const y = Math.min(elem.y1, elem.y2);
      const w = Math.abs(elem.x2 - elem.x1);
      const h = Math.abs(elem.y2 - elem.y1);
      ctx.strokeRect(x, y, w, h);

    } else if (elem.tool === 'circle') {
      ctx.beginPath();
      const rx = Math.abs(elem.x2 - elem.x1) / 2;
      const ry = Math.abs(elem.y2 - elem.y1) / 2;
      const cx = Math.min(elem.x1, elem.x2) + rx;
      const cy = Math.min(elem.y1, elem.y2) + ry;
      ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
      ctx.stroke();

    } else if (elem.tool === 'arrow') {
      drawArrow(ctx, elem.x1, elem.y1, elem.x2, elem.y2, elem.size);

    } else if (elem.tool === 'text') {
      ctx.font = '600 ' + (elem.size * 5) + 'px Inter, sans-serif';
      ctx.fillText(elem.text, elem.x1, elem.y1);
    }

    ctx.restore();
  }

  function drawArrow(context, fromx, fromy, tox, toy, width) {
    const headlen = Math.max(12, width * 3);
    const angle = Math.atan2(toy - fromy, tox - fromx);

    context.beginPath();
    context.moveTo(fromx, fromy);
    context.lineTo(tox, toy);
    context.stroke();

    context.beginPath();
    context.moveTo(tox, toy);
    context.lineTo(tox - headlen * Math.cos(angle - Math.PI / 6), toy - headlen * Math.sin(angle - Math.PI / 6));
    context.lineTo(tox - headlen * Math.cos(angle + Math.PI / 6), toy - headlen * Math.sin(angle + Math.PI / 6));
    context.closePath();
    context.fill();
  }

  // --- 5. Mouse & Pointer Event Listeners ---
  function getCoordinates(e) {
    return {
      x: e.clientX,
      y: e.clientY
    };
  }

  // Throttle cursor movement broadcasts (max 30 packets/sec)
  let lastCursorBroadcast = 0;
  window.addEventListener('pointermove', (e) => {
    const coords = getCoordinates(e);
    const now = Date.now();
    if (now - lastCursorBroadcast > 35) {
      socket.emit('cursor:move', coords);
      lastCursorBroadcast = now;
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return; // Primary click only
    isDrawing = true;
    const { x, y } = getCoordinates(e);
    startX = x;
    startY = y;

    if (currentTool === 'text') {
      const text = prompt('Enter text note:');
      if (text && text.trim()) {
        const action = {
          tool: 'text',
          text: text.trim(),
          x1: x,
          y1: y,
          color: currentColor,
          size: currentSize
        };
        drawingElements.push(action);
        socket.emit('draw:action', action);
        renderAll();
        updateMetrics();
      }
      isDrawing = false;
      return;
    }

    if (currentTool === 'pen' || currentTool === 'eraser') {
      currentStroke = [{ x, y }];
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isDrawing) return;
    const { x, y } = getCoordinates(e);

    if (currentTool === 'pen' || currentTool === 'eraser') {
      currentStroke.push({ x, y });

      // Live stroke preview
      ctx.save();
      ctx.strokeStyle = currentColor;
      ctx.lineWidth = currentSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (currentTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.lineWidth = currentSize * 3;
      }

      ctx.beginPath();
      const p1 = currentStroke[currentStroke.length - 2];
      const p2 = currentStroke[currentStroke.length - 1];
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();

    } else {
      // Shape preview: re-render stored items and overlay temporary shape
      renderAll();
      const tempElement = {
        tool: currentTool,
        x1: startX,
        y1: startY,
        x2: x,
        y2: y,
        color: currentColor,
        size: currentSize
      };
      drawSingleElement(tempElement);
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!isDrawing) return;
    isDrawing = false;
    const { x, y } = getCoordinates(e);

    let action = null;
    if (currentTool === 'pen' || currentTool === 'eraser') {
      if (currentStroke.length > 1) {
        action = {
          tool: currentTool,
          points: currentStroke,
          color: currentColor,
          size: currentSize
        };
      }
      currentStroke = [];
    } else {
      action = {
        tool: currentTool,
        x1: startX,
        y1: startY,
        x2: x,
        y2: y,
        color: currentColor,
        size: currentSize
      };
    }

    if (action) {
      drawingElements.push(action);
      socket.emit('draw:action', action);
      renderAll();
      updateMetrics();
    }
  });

  // --- 6. Multiplayer Remote Cursors ---
  function updateRemoteCursor(peer) {
    let cursorEl = peerCursors.get(peer.id);
    if (!cursorEl) {
      cursorEl = document.createElement('div');
      cursorEl.className = 'peer-cursor';
      cursorEl.style.setProperty('--peer-color', peer.color);
      cursorEl.innerHTML = `
        <svg class="peer-pointer" viewBox="0 0 24 24" fill="${peer.color}" stroke="#FFFFFF" stroke-width="1.5">
          <path d="M3 3l7 18 3-7 7-3L3 3z"></path>
        </svg>
        <span class="peer-nametag">${peer.name}</span>
      `;
      cursorOverlay.appendChild(cursorEl);
      peerCursors.set(peer.id, cursorEl);
    }
    cursorEl.style.transform = `translate(${peer.x}px, ${peer.y}px)`;
  }

  function renderCollaborators(users) {
    collaboratorsListEl.innerHTML = '';
    users.forEach(u => {
      const avatar = document.createElement('div');
      avatar.className = 'collaborator-avatar';
      avatar.style.backgroundColor = u.color;
      avatar.textContent = u.name.charAt(0).toUpperCase();
      avatar.title = u.name;
      collaboratorsListEl.appendChild(avatar);
    });
  }

  // --- 7. Toolbar Interaction ---
  // Tool buttons
  document.querySelectorAll('.tool-btn[data-tool]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tool-btn[data-tool]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentTool = btn.dataset.tool;
    });
  });

  // Color selection
  document.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      currentColor = dot.dataset.color;
    });
  });

  const customColorPicker = document.getElementById('customColorPicker');
  customColorPicker.addEventListener('input', (e) => {
    currentColor = e.target.value;
    document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
  });

  // Stroke thickness
  document.querySelectorAll('.stroke-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.stroke-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentSize = parseInt(btn.dataset.size, 10);
    });
  });

  // Clear Board
  document.getElementById('btnClear').addEventListener('click', () => {
    if (confirm('Clear the entire collaborative board?')) {
      drawingElements = [];
      socket.emit('board:clear');
      renderAll();
      updateMetrics();
      showToast('Board cleared');
    }
  });

  // Undo
  document.getElementById('btnUndo').addEventListener('click', () => {
    socket.emit('board:undo');
  });

  // Export PNG
  document.getElementById('btnExport').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `SyncBoard_${roomId}_${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Snapshot exported as PNG 🖼️');
  });

  // Share Room Link
  document.getElementById('btnShareRoom').addEventListener('click', () => {
    const url = window.location.origin + window.location.pathname + '?room=' + encodeURIComponent(roomId);
    navigator.clipboard.writeText(url).then(() => {
      showToast('Invite link copied to clipboard! 📋');
    });
  });

  // Theme Toggle
  const themeToggle = document.getElementById('themeToggle');
  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('theme-light');
    showToast(document.body.classList.contains('theme-light') ? 'Switched to Light Mode' : 'Switched to Dark Mode');
  });

  // Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      socket.emit('board:undo');
    } else if (e.key.toLowerCase() === 'p') {
      document.querySelector('[data-tool="pen"]').click();
    } else if (e.key.toLowerCase() === 'e') {
      document.querySelector('[data-tool="eraser"]').click();
    } else if (e.key.toLowerCase() === 'r') {
      document.querySelector('[data-tool="rectangle"]').click();
    } else if (e.key.toLowerCase() === 'c') {
      document.querySelector('[data-tool="circle"]').click();
    } else if (e.key.toLowerCase() === 'a') {
      document.querySelector('[data-tool="arrow"]').click();
    } else if (e.key.toLowerCase() === 't') {
      document.querySelector('[data-tool="text"]').click();
    }
  });

  // --- 8. Helpers ---
  function updateMetrics() {
    elementCountEl.textContent = `${drawingElements.length} Elements`;
  }

  function showToast(msg) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'toastOut 0.3s forwards';
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

})();
