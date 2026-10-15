const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Room state storage: roomId -> { history: [], users: Map(socketId -> { id, name, color, x, y }) }
const rooms = new Map();

function getOrCreateRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, {
      history: [],
      users: new Map()
    });
  }
  return rooms.get(roomId);
}

const PALETTE = [
  '#38BDF8', '#818CF8', '#34D399', '#F472B6',
  '#FBBF24', '#A78BFA', '#F87171', '#2DD4BF'
];

io.on('connection', (socket) => {
  let currentRoom = null;
  let currentUser = null;

  // Join a specific collaboration room
  socket.on('room:join', ({ roomId, userName }) => {
    currentRoom = roomId || 'default-board';
    socket.join(currentRoom);

    const room = getOrCreateRoom(currentRoom);
    const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    currentUser = {
      id: socket.id,
      name: userName || 'Creator #' + socket.id.substring(0, 4),
      color: color,
      x: -1000,
      y: -1000
    };

    room.users.set(socket.id, currentUser);

    // 1. Send existing drawing history to the new joiner
    socket.emit('history:init', {
      history: room.history,
      user: currentUser
    });

    // 2. Broadcast updated user list to all participants in this room
    io.to(currentRoom).emit('users:update', Array.from(room.users.values()));
  });

  // Real-time drawing element broadcast & persistence
  socket.on('draw:action', (action) => {
    if (!currentRoom) return;
    const room = getOrCreateRoom(currentRoom);
    room.history.push(action);
    // Limit history to 5000 elements per room to prevent memory leaks
    if (room.history.length > 5000) {
      room.history.shift();
    }
    // Broadcast to other peers in room
    socket.to(currentRoom).emit('draw:action', action);
  });

  // Multiplayer cursor movement
  socket.on('cursor:move', (coords) => {
    if (!currentRoom || !currentUser) return;
    currentUser.x = coords.x;
    currentUser.y = coords.y;
    socket.to(currentRoom).emit('cursor:update', {
      id: socket.id,
      name: currentUser.name,
      color: currentUser.color,
      x: coords.x,
      y: coords.y
    });
  });

  // Clear board
  socket.on('board:clear', () => {
    if (!currentRoom) return;
    const room = getOrCreateRoom(currentRoom);
    room.history = [];
    io.to(currentRoom).emit('board:clear');
  });

  // Undo last action
  socket.on('board:undo', () => {
    if (!currentRoom) return;
    const room = getOrCreateRoom(currentRoom);
    if (room.history.length > 0) {
      room.history.pop();
      io.to(currentRoom).emit('history:sync', room.history);
    }
  });

  // Disconnect & cleanup
  socket.on('disconnect', () => {
    if (currentRoom && rooms.has(currentRoom)) {
      const room = rooms.get(currentRoom);
      room.users.delete(socket.id);
      socket.to(currentRoom).emit('cursor:remove', socket.id);
      io.to(currentRoom).emit('users:update', Array.from(room.users.values()));

      if (room.users.size === 0 && room.history.length === 0) {
        rooms.delete(currentRoom);
      }
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`===================================================`);
  console.log(`  🚀 SyncBoard Real-Time Server running on port ${PORT}`);
  console.log(`  🌐 Local URL: http://localhost:${PORT}`);
  console.log(`===================================================`);
});
