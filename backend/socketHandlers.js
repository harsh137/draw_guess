const { createRoom, joinRoom, leaveRoom, getRoom, updateRoomState } = require('./roomManager');

const socketRoomMap = {}; // Map socketId -> roomId

const words = [
    'apple', 'banana', 'car', 'dog', 'elephant', 'flower', 'guitar', 'house', 'island', 'jellyfish',
    'kite', 'lion', 'moon', 'nest', 'owl', 'pizza', 'queen', 'robot', 'sun', 'tree',
    'umbrella', 'violin', 'whale', 'xylophone', 'yacht', 'zebra',
    'airplane', 'butterfly', 'cactus', 'dolphin', 'eagle', 'fire', 'giraffe', 'helicopter', 'ice cream',
    'jungle', 'kangaroo', 'lamp', 'mountain', 'nurse', 'ocean', 'penguin', 'rainbow', 'snowman', 'tiger',
    'unicorn', 'volcano', 'watch', 'x-ray', 'yoyo', 'zoo'
];

const getRandomWords = (count = 3) => {
    const shuffled = words.sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
};

// Timer mapping
const roomTimers = {};

const registerSocketHandlers = (io, socket) => {

    // --- Room Events ---
    socket.on('create_room', ({ username, settings }, callback) => {
        const roomId = createRoom(socket.id, settings);
        const player = { id: socket.id, username, score: 0 };
        const { room } = joinRoom(roomId, player);

        socketRoomMap[socket.id] = roomId;
        socket.join(roomId);
        callback({ roomId, room });
        io.to(roomId).emit('room_update', room);
    });

    socket.on('join_room', ({ roomId, username }, callback) => {
        const player = { id: socket.id, username, score: 0 };
        const result = joinRoom(roomId, player);

        if (result.error) {
            return callback({ error: result.error });
        }

        socketRoomMap[socket.id] = roomId;
        socket.join(roomId);
        callback({ room: result.room });
        io.to(roomId).emit('room_update', result.room);
    });

    socket.on('leave_room', () => {
        const roomId = socketRoomMap[socket.id];
        if (roomId) {
            const room = leaveRoom(roomId, socket.id);
            delete socketRoomMap[socket.id];
            socket.leave(roomId);

            if (room) {
                // Room still exists, update others
                io.to(roomId).emit('room_update', room);
            } else {
                // Room was deleted (host left or empty), notify anyone remaining to leave/reset
                // If Host left, 'room' is null, meaning we should check if players are still in the room?
                // Actually if host left, we deleted room from memory. We should tell remaining socket users in that room.
                io.to(roomId).emit('game_over', []); // Or custom 'room_closed'
                io.to(roomId).emit('chat_message', { type: 'system', text: 'Host disconnected. Room closed.' });
                io.in(roomId).socketsLeave(roomId); // Force leave
            }
        }
    });

    socket.on('update_settings', ({ settings }) => {
        const roomId = socketRoomMap[socket.id];
        const room = getRoom(roomId);
        if (room && room.host === socket.id) {
            room.settings = { ...room.settings, ...settings };
            io.to(roomId).emit('room_update', room);
        }
    });


    // --- Game Events ---

    socket.on('start_game', () => {
        console.log('🎮 START_GAME event received from socket:', socket.id);
        const roomId = socketRoomMap[socket.id];
        console.log('  - Room ID:', roomId);
        const room = getRoom(roomId);
        console.log('  - Room exists:', !!room);
        console.log('  - Is host:', room && room.host === socket.id);
        console.log('  - Game running:', room && room.gameState.isRunning);

        if (room && room.host === socket.id && !room.gameState.isRunning) {
            console.log('✅ Starting game for room:', roomId);
            updateRoomState(roomId, { isRunning: true, currentRound: 1, currentDrawerIndex: 0 });
            startTurn(io, roomId);
        } else {
            console.log('❌ Cannot start game:');
            if (!room) console.log('   - Room not found');
            if (room && room.host !== socket.id) console.log('   - Not the host');
            if (room && room.gameState.isRunning) console.log('   - Game already running');
        }
    });

    socket.on('word_chosen', ({ word }) => {
        const roomId = socketRoomMap[socket.id];
        const room = getRoom(roomId);
        if (room && room.gameState.drawer === socket.id) {
            room.gameState.word = word;
            room.gameState.timer = room.settings.drawTime;

            // Notify everyone round is officially starting with timer
            io.to(roomId).emit('round_start', {
                drawer: socket.id,
                timer: room.settings.drawTime,
                // No word options needed here, just timer start
            });

            // CRITICAL: Update room state so drawer sees the word and guessers see underscores
            io.to(roomId).emit('room_update', room);

            io.to(roomId).emit('chat_message', { type: 'system', text: `Player is drawing!` });

            // Start Timer Tick
            clearInterval(roomTimers[roomId]);
            roomTimers[roomId] = setInterval(() => {
                room.gameState.timer -= 1;
                io.to(roomId).emit('timer_update', room.gameState.timer);

                if (room.gameState.timer <= 0) {
                    endTurn(io, roomId);
                }
            }, 1000);
        }
    });

    socket.on('draw', (data) => {
        const roomId = socketRoomMap[socket.id];
        socket.to(roomId).emit('draw', data);

        const room = getRoom(roomId);
        if (room) {
            room.canvas.push(data);
        }
    });

    socket.on('clear_canvas', () => {
        const roomId = socketRoomMap[socket.id];
        const room = getRoom(roomId);
        if (room) {
            room.canvas = [];
            io.to(roomId).emit('clear_canvas');
        }
    });

    socket.on('send_message', ({ message, username }) => {
        const roomId = socketRoomMap[socket.id];
        const room = getRoom(roomId);

        if (!room) return;

        // Check if it's a correct guess
        if (room.gameState.word && message.toLowerCase().trim() === room.gameState.word.toLowerCase()) {
            const player = room.players.find(p => p.id === socket.id);

            // Check validity: is player, not drawer, and hasn't guessed yet
            const hasGuessed = room.gameState.guessedPlayers && room.gameState.guessedPlayers.includes(socket.id);

            if (player && socket.id !== room.gameState.drawer && !hasGuessed) {
                // Initialize if missing (safety)
                if (!room.gameState.guessedPlayers) room.gameState.guessedPlayers = [];
                room.gameState.guessedPlayers.push(socket.id);

                const points = Math.ceil(room.gameState.timer * 10 / room.settings.drawTime) + 10;
                player.score += points;

                io.to(roomId).emit('chat_message', {
                    type: 'system',
                    text: `${username} guessed the word!`,
                    isCorrect: true
                });
                io.to(roomId).emit('room_update', room);

                // Check if everyone (except drawer) has guessed
                const totalGuessers = room.players.length - 1;
                if (totalGuessers > 0 && room.gameState.guessedPlayers.length >= totalGuessers) {
                    io.to(roomId).emit('chat_message', { type: 'system', text: 'Everyone guessed correctly! Ending round early.' });
                    endTurn(io, roomId);
                }
            }
        } else {
            io.to(roomId).emit('chat_message', { type: 'user', username, text: message });
        }
    });

    socket.on('disconnect', () => {
        const roomId = socketRoomMap[socket.id];
        if (roomId) {
            const room = leaveRoom(roomId, socket.id); // Returns null if deleted
            delete socketRoomMap[socket.id];

            if (room) {
                io.to(roomId).emit('room_update', room);
            } else {
                // Room deleted (likely Host disconnected)
                io.to(roomId).emit('chat_message', { type: 'system', text: 'Host disconnected. Room closed.' });
                io.to(roomId).emit('game_over', []); // Send to Lobby
            }
            // Cleanup timer if empty or deleted
            if (!room) clearInterval(roomTimers[roomId]);
        }
        console.log('User disconnected:', socket.id);
    });
};

const startTurn = (io, roomId) => {
    console.log('🎬 START_TURN called for room:', roomId);
    const room = getRoom(roomId);
    if (!room) {
        console.log('❌ Room not found in startTurn');
        return;
    }

    // Select drawer
    const drawerIndex = room.gameState.currentDrawerIndex % room.players.length;
    const drawer = room.players[drawerIndex];
    console.log('  - Drawer index:', drawerIndex);
    console.log('  - Drawer:', drawer);

    room.gameState.drawer = drawer.id;
    room.canvas = [];

    const wordOptions = getRandomWords();
    console.log('  - Word options generated:', wordOptions);

    updateRoomState(roomId, { drawer: drawer.id, word: null, timer: 0, guessedPlayers: [] });

    io.to(roomId).emit('room_update', room);
    io.to(roomId).emit('clear_canvas');

    // Notify drawer to choose word (and everyone else that round started selection phase)
    const roundData = {
        drawer: drawer.id,
        timer: 0, // Wait for choice
        round: room.gameState.currentRound
    };

    console.log('  - Fetching sockets in room...');
    // Send to everyone in the room with different data
    // Drawer gets word options, others don't
    io.in(roomId).fetchSockets().then(sockets => {
        console.log('  - Found', sockets.length, 'sockets in room');
        sockets.forEach(s => {
            if (s.id === drawer.id) {
                // Send word options to drawer
                console.log('  ✅ Sending word options to drawer:', s.id);
                s.emit('round_start', { ...roundData, wordOptions });
            } else {
                // Send without options to guessers
                console.log('  📢 Sending round_start to guesser:', s.id);
                s.emit('round_start', roundData);
            }
        });
        console.log('  ✅ All round_start events sent');
    });
};

const endTurn = (io, roomId) => {
    const room = getRoom(roomId);
    if (!room) return;
    clearInterval(roomTimers[roomId]);

    io.to(roomId).emit('chat_message', { type: 'system', text: `Round over! The word was: ${room.gameState.word}` });

    // Next drawer
    room.gameState.currentDrawerIndex++;

    // Check rounds
    if (room.gameState.currentDrawerIndex >= room.players.length * room.settings.rounds) {
        // End Game
        io.to(roomId).emit('game_over', room.players);
        room.gameState.isRunning = false;
        // Reset or delete room?
    } else {
        // Next Turn delay
        setTimeout(() => {
            startTurn(io, roomId);
        }, 3000);
    }
};

module.exports = { registerSocketHandlers };
