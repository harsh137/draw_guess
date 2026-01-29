const { v4: uuidv4 } = require('uuid');

const rooms = {};

const createRoom = (hostSocketId, settings = {}) => {
    const roomId = uuidv4().slice(0, 6).toUpperCase();
    rooms[roomId] = {
        roomId,
        players: [],
        host: hostSocketId,
        settings: {
            rounds: settings.rounds || 3,
            drawTime: settings.drawTime || 60,
        },
        gameState: {
            isRunning: false,
            currentRound: 0,
            currentDrawerIndex: 0,
            drawer: null,
            word: null,
            timer: 0,
        },
        chat: [],
        canvas: [], // Store drawing history
    };
    return roomId;
};

const getRoom = (roomId) => rooms[roomId];

const joinRoom = (roomId, player) => {
    const room = rooms[roomId];
    if (!room) return { error: 'Room not found' };

    // Check if player already exists/rejoining? For now simple append
    room.players.push(player);
    return { room };
};

const leaveRoom = (roomId, socketId) => {
    const room = rooms[roomId];
    if (!room) return;

    room.players = room.players.filter(p => p.id !== socketId);

    // If host leaves, delete the room (per user request)
    if (room.host === socketId) {
        delete rooms[roomId]; // Harsh deletion
        return null; // Signals room is gone
    }

    // Clean up empty rooms
    if (room.players.length === 0) {
        delete rooms[roomId];
    }

    return room.players.length === 0 ? null : room;
};

const updateRoomState = (roomId, updates) => {
    const room = rooms[roomId];
    if (!room) return;
    Object.assign(room.gameState, updates);
    return room;
}

module.exports = {
    createRoom,
    getRoom,
    joinRoom,
    leaveRoom,
    updateRoomState
};
