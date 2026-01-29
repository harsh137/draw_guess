import React, { useEffect, useState, useRef } from 'react';
import { useSocket } from '../context/SocketContext';
import Canvas from '../components/Canvas';
import Chat from '../components/Chat';
import { Pencil, Eraser, Clock, Trophy, User, MessageCircle, RefreshCw, Palette } from 'lucide-react';

const Game = ({ room, username, onGameOver }) => {
    const socket = useSocket();
    const [timer, setTimer] = useState(room.gameState.timer || 0);
    const [messages, setMessages] = useState(room.chat || []);
    const [wordOptions, setWordOptions] = useState([]);

    // Drawing tool states
    const [selectedColor, setSelectedColor] = useState('#000000');
    const [penSize, setPenSize] = useState(5);
    const [activeTool, setActiveTool] = useState('pen');

    // Color palette
    const colors = [
        '#000000', // Black
        '#FF0000', // Red
        '#00FF00', // Green
        '#0000FF', // Blue
        '#FFFF00', // Yellow
        '#FF00FF', // Magenta
        '#00FFFF', // Cyan
        '#FF8800', // Orange
        '#8B4513', // Brown
        '#FFFFFF', // White
    ];

    // Pen sizes
    const penSizes = [
        { label: 'S', value: 2 },
        { label: 'M', value: 5 },
        { label: 'L', value: 10 },
    ];

    // Game State derived from room
    const isDrawer = room.gameState.drawer === socket.id;
    const currentDrawerName = room.players.find(p => p.id === room.gameState.drawer)?.username || 'Unknown';

    useEffect(() => {
        if (!socket) return;

        console.log("Game Mounted. Socket ID:", socket.id);
        console.log("Initial isDrawer:", isDrawer);
        console.log("Initial wordOptions:", wordOptions);

        socket.on('chat_message', (msg) => {
            setMessages((prev) => [...prev, msg]);
        });

        socket.on('timer_update', (time) => {
            setTimer(time);
        });

        // Unified round_start handler
        socket.on('round_start', ({ drawer, timer, wordOptions: options }) => {
            console.log("🎯 ROUND_START EVENT RECEIVED");
            console.log("  - Drawer ID:", drawer);
            console.log("  - My Socket ID:", socket.id);
            console.log("  - Am I drawer?:", drawer === socket.id);
            console.log("  - Word Options:", options);
            console.log("  - Timer:", timer);

            if (options && options.length > 0) {
                console.log("✅ Setting word options:", options);
                setWordOptions(options);
            } else {
                console.log("❌ No word options received");
                setWordOptions([]);
            }
            setTimer(timer);
        });

        socket.on('game_over', (finalPlayers) => {
            onGameOver(finalPlayers);
        });

        return () => {
            socket.off('chat_message');
            socket.off('timer_update');
            socket.off('round_start');
            socket.off('game_over');
        };
    }, [socket, room]);

    // Debug: Track wordOptions changes
    useEffect(() => {
        console.log("📝 wordOptions state changed:", wordOptions);
        console.log("📝 wordOptions.length:", wordOptions.length);
        console.log("📝 Current isDrawer:", isDrawer);
        console.log("📝 Should show modal?:", isDrawer && wordOptions.length > 0);
    }, [wordOptions, isDrawer]);

    const handleWordSelect = (word) => {
        if (!word) return;
        console.log("Selecting word:", word);
        socket.emit('word_chosen', { word });
        setWordOptions([]);
    };

    const handleClearCanvas = () => {
        socket.emit('clear_canvas');
    };

    return (
        <div className="flex h-screen bg-slate-50 font-sans text-slate-900">
            {/* Left Sidebar: Players */}
            <div className="w-64 bg-white border-r border-slate-200 flex flex-col shadow-sm">
                <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                        <Trophy size={16} /> Leaderboard
                    </h3>
                </div>
                <ul className="flex-1 overflow-y-auto p-2 space-y-1">
                    {room.players.sort((a, b) => b.score - a.score).map((p, i) => (
                        <li key={p.id} className={`flex items-center justify-between p-3 rounded-lg transition-colors ${p.id === room.gameState.drawer ? 'bg-amber-50 border border-amber-200' : 'bg-white hover:bg-slate-50 border border-transparent'}`}>
                            <div className="flex items-center gap-3">
                                <span className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${i < 3 ? 'bg-yellow-400 text-white' : 'bg-slate-200 text-slate-600'}`}>
                                    {i + 1}
                                </span>
                                <div className="flex flex-col">
                                    <span className={`text-sm font-semibold ${p.id === socket.id ? 'text-blue-600' : 'text-slate-700'}`}>
                                        {p.username} {p.id === socket.id && '(You)'}
                                    </span>
                                    <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                                        {p.id === room.gameState.drawer ? <><Pencil size={10} /> Drawing</> : 'Guessing'}
                                    </span>
                                </div>
                            </div>
                            <span className="font-bold text-slate-700">{p.score}</span>
                        </li>
                    ))}
                </ul>
                <div className="p-4 bg-slate-900 border-t border-slate-800 text-slate-400 flex flex-col gap-1">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500">Room Code</span>
                    <span className="font-mono text-2xl font-bold text-white tracking-widest bg-slate-800/50 p-2 rounded text-center select-all cursor-pointer hover:bg-slate-800 transition-colors" title="Click to copy" onClick={() => navigator.clipboard.writeText(room.roomId)}>
                        {room.roomId}
                    </span>
                </div>            </div>

            {/* Main Game Area */}
            <div className="flex-1 flex flex-col relative min-w-0">
                {/* Header Bar */}
                <div className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm z-20">
                    <div className="flex items-center gap-4 text-slate-500 font-medium">
                        <Clock size={20} />
                        <span>Round {room.gameState.currentRound} / {room.settings.rounds}</span>
                    </div>

                    {/* Current Word Display */}
                    <div className="flex-1 flex justify-center">
                        {isDrawer ? (
                            <div className="flex flex-col items-center">
                                <span className="text-xs font-bold text-slate-400 uppercase mb-1">Draw this word</span>
                                <span className="text-2xl font-bold text-blue-600 tracking-widest leading-none">
                                    {room.gameState.word || "CHOOSING..."}
                                </span>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center">
                                <span className="text-xs font-bold text-slate-400 uppercase mb-1">{currentDrawerName} is drawing</span>
                                <div className="flex gap-2">
                                    {/* Obfuscate word */}
                                    {room.gameState.word ? (
                                        room.gameState.word.split('').map((char, i) => (
                                            <span key={i} className="text-2xl font-bold border-b-2 border-slate-300 w-6 text-center text-slate-800 leading-none">
                                                {/[a-zA-Z]/.test(char) ? '_' : char}
                                            </span>
                                        ))
                                    ) : (
                                        <span className="text-xl font-medium text-slate-400 animate-pulse">Waiting for word...</span>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="w-12 h-12 rounded-full border-4 border-slate-100 flex items-center justify-center bg-white shadow-inner">
                        <span className={`text-lg font-bold ${timer <= 10 ? 'text-red-500' : 'text-slate-700'}`}>{timer}</span>
                    </div>
                </div>

                {/* Canvas Wrapper */}
                <div className="flex-1 bg-slate-100 p-6 flex items-center justify-center relative overflow-hidden">
                    <div className="relative shadow-xl rounded-xl border border-slate-200 bg-white overflow-hidden">
                        <Canvas isDrawer={isDrawer} color={selectedColor} lineWidth={penSize} tool={activeTool} />

                        {/* Drawing Toolbar for Drawer */}
                        {isDrawer && (
                            <div className="absolute top-4 left-4 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 space-y-4 max-w-[200px]">
                                {/* Tool Toggle */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tool</label>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => setActiveTool('pen')}
                                            className={`flex-1 p-3 rounded-lg border-2 transition-all ${activeTool === 'pen'
                                                ? 'border-blue-500 bg-blue-50 text-blue-600'
                                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                                                }`}
                                            title="Pen"
                                        >
                                            <Pencil size={20} className="mx-auto" />
                                        </button>
                                        <button
                                            onClick={() => setActiveTool('eraser')}
                                            className={`flex-1 p-3 rounded-lg border-2 transition-all ${activeTool === 'eraser'
                                                ? 'border-pink-500 bg-pink-50 text-pink-600'
                                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                                                }`}
                                            title="Eraser"
                                        >
                                            <Eraser size={20} className="mx-auto" />
                                        </button>
                                    </div>
                                </div>

                                {/* Color Picker */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                                        <Palette size={12} />
                                        Color
                                    </label>
                                    <div className="grid grid-cols-5 gap-2">
                                        {colors.map((color) => (
                                            <button
                                                key={color}
                                                onClick={() => setSelectedColor(color)}
                                                className={`w-8 h-8 rounded-lg border-2 transition-all ${selectedColor === color
                                                    ? 'border-blue-500 scale-110 shadow-md'
                                                    : 'border-slate-300 hover:scale-105'
                                                    }`}
                                                style={{ backgroundColor: color }}
                                                title={color}
                                            />
                                        ))}
                                    </div>
                                </div>

                                {/* Pen Size */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Size</label>
                                    <div className="flex gap-2">
                                        {penSizes.map((size) => (
                                            <button
                                                key={size.value}
                                                onClick={() => setPenSize(size.value)}
                                                className={`flex-1 p-3 rounded-lg border-2 transition-all font-bold ${penSize === size.value
                                                    ? 'border-blue-500 bg-blue-50 text-blue-600'
                                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                                                    }`}
                                                title={`${size.value}px`}
                                            >
                                                {size.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Clear Canvas */}
                                <div className="pt-2 border-t border-slate-200">
                                    <button
                                        onClick={handleClearCanvas}
                                        className="w-full py-2 px-3 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 hover:border-red-300 transition-all text-red-600 font-medium text-sm flex items-center justify-center gap-2"
                                        title="Clear Canvas"
                                    >
                                        <RefreshCw size={16} />
                                        Clear
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Word Choice Overlay */}
                    {isDrawer && wordOptions.length > 0 && (
                        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
                            <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-2xl w-full mx-4 animate-in fade-in zoom-in duration-300 border border-slate-200">
                                <h2 className="text-2xl font-bold mb-2 text-center text-slate-800">It's your turn to draw!</h2>
                                <p className="text-slate-500 text-center mb-8">Choose a word to start the round</p>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    {wordOptions.map((word) => (
                                        <button
                                            key={word}
                                            onClick={() => handleWordSelect(word)}
                                            className="px-6 py-6 bg-slate-50 border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50 hover:text-blue-600 text-slate-700 font-bold rounded-xl text-lg transition-all transform hover:-translate-y-1 shadow-sm uppercase tracking-wider"
                                        >
                                            {word}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Right Sidebar: Chat */}
            <div className="w-80 bg-white border-l border-slate-200 flex flex-col shadow-sm">
                <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2 text-slate-600 font-semibold">
                    <MessageCircle size={18} />
                    <span>Room Chat</span>
                </div>
                <div className="flex-1 overflow-hidden">
                    <Chat messages={messages} username={username} isDrawer={isDrawer} />
                </div>
            </div>
        </div>
    );
};

export default Game;
