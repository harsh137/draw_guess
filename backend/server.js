const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: process.env.CORS_ORIGIN || "*", // Use env var for production security
        methods: ["GET", "POST"],
        credentials: true
    },
    transports: ['websocket', 'polling'], // Support both transports
    pingTimeout: 60000,
    pingInterval: 25000,
    upgradeTimeout: 30000,
    maxHttpBufferSize: 1e8
});

const PORT = process.env.PORT || 5000;

// Store rooms and state in memory
const registerSocketHandlers = require('./socketHandlers').registerSocketHandlers;

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);
    registerSocketHandlers(io, socket);
});

server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
