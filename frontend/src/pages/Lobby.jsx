import React, { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import { Users, Play, Copy, Crown, User, Settings, Clock, Hash } from 'lucide-react';

const Lobby = ({ room, username }) => {
    const socket = useSocket();
    const isHost = room.host === socket.id;

    // Local state for settings to avoid jitter, sync on room update
    const [rounds, setRounds] = useState(room.settings.rounds);
    const [drawTime, setDrawTime] = useState(room.settings.drawTime);

    useEffect(() => {
        setRounds(room.settings.rounds);
        setDrawTime(room.settings.drawTime);
    }, [room.settings]);

    const handleStartGame = () => {
        socket.emit('start_game');
    };

    const handleUpdateSettings = (newSettings) => {
        if (!isHost) return;
        socket.emit('update_settings', { settings: newSettings });
    };

    const copyCode = () => {
        navigator.clipboard.writeText(room.roomId);
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl border border-slate-100 overflow-hidden flex flex-col md:flex-row">

                {/* Left Side: Room Info & Settings */}
                <div className="md:w-1/3 bg-slate-900 p-8 text-white flex flex-col gap-6">
                    <div>
                        <h2 className="text-3xl font-bold mb-2">Lobby</h2>
                        <div
                            onClick={copyCode}
                            className="mt-4 bg-slate-800 p-3 rounded-lg flex items-center justify-between cursor-pointer hover:bg-slate-700 transition-colors group border border-slate-700 hover:border-blue-500"
                        >
                            <div>
                                <span className="text-xs text-slate-400 block uppercase tracking-wider">Room Code</span>
                                <span className="font-mono text-2xl font-bold text-blue-400 tracking-widest">{room.roomId}</span>
                            </div>
                            <Copy size={20} className="text-slate-500 group-hover:text-white transition-colors" />
                        </div>
                    </div>

                    {/* Game Settings */}
                    <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-800">
                        <h3 className="flex items-center gap-2 font-bold text-slate-300 mb-4 uppercase text-sm tracking-wider">
                            <Settings size={16} /> Game Settings
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <label className="flex items-center justify-between text-sm text-slate-400 mb-1">
                                    <span className="flex items-center gap-2"><Hash size={14} /> Rounds</span>
                                    <span className="text-white font-bold">{rounds}</span>
                                </label>
                                <input
                                    type="range"
                                    min="1" max="10"
                                    value={rounds}
                                    disabled={!isHost}
                                    onChange={(e) => {
                                        const val = parseInt(e.target.value);
                                        setRounds(val);
                                        handleUpdateSettings({ rounds: val });
                                    }}
                                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                />
                            </div>

                            <div>
                                <label className="flex items-center justify-between text-sm text-slate-400 mb-1">
                                    <span className="flex items-center gap-2"><Clock size={14} /> Draw Time</span>
                                    <span className="text-white font-bold">{drawTime}s</span>
                                </label>
                                <select
                                    value={drawTime}
                                    disabled={!isHost}
                                    onChange={(e) => {
                                        const val = parseInt(e.target.value);
                                        setDrawTime(val);
                                        handleUpdateSettings({ drawTime: val });
                                    }}
                                    className="w-full bg-slate-700 border border-slate-600 text-white text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <option value="30">30 Seconds</option>
                                    <option value="45">45 Seconds</option>
                                    <option value="60">60 Seconds</option>
                                    <option value="90">90 Seconds</option>
                                    <option value="120">120 Seconds</option>
                                </select>
                            </div>
                        </div>
                        {!isHost && <p className="text-xs text-slate-500 mt-3 italic">Only the host can change settings.</p>}
                    </div>
                </div>

                {/* Right Side: Players */}
                <div className="md:w-2/3 p-8 flex flex-col">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                            <Users className="text-blue-500" />
                            Players
                            <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-xs font-bold">{room.players.length}</span>
                        </h3>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-2 mb-8 pr-2 max-h-[400px]">
                        {room.players.map((player) => (
                            <div key={player.id} className="flex items-center p-3 bg-white rounded-xl border border-slate-100 hover:border-blue-100 hover:shadow-sm transition-all group">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-sm mr-4 ${player.id === room.host ? 'bg-gradient-to-br from-amber-400 to-orange-500' : 'bg-gradient-to-br from-blue-400 to-indigo-500'}`}>
                                    {player.id === room.host ? <Crown size={18} /> : <User size={18} />}
                                </div>
                                <div className="flex flex-col">
                                    <span className="font-bold text-slate-800 flex items-center gap-2">
                                        {player.username}
                                        {player.id === socket.id && <span className="bg-slate-100 text-slate-500 text-[10px] px-1.5 py-0.5 rounded uppercase tracking-wider">You</span>}
                                    </span>
                                    <span className="text-xs text-slate-400 font-medium group-hover:text-blue-400 transition-colors">
                                        {player.id === room.host ? 'Lobby Host' : 'Player'}
                                    </span>
                                </div>
                            </div>
                        ))}
                        {/* Empty slots placeholders */}
                        {Array.from({ length: Math.max(0, 4 - room.players.length) }).map((_, i) => (
                            <div key={i} className="flex items-center p-3 border-2 border-dashed border-slate-100 rounded-xl">
                                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-200 mr-4">
                                    <User size={18} />
                                </div>
                                <span className="text-slate-300 font-medium italic">Empty Slot</span>
                            </div>
                        ))}
                    </div>

                    <div className="mt-auto">
                        {isHost ? (
                            <button
                                onClick={handleStartGame}
                                className="w-full py-4 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white text-lg font-bold rounded-xl shadow-lg shadow-green-500/20 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-3"
                            >
                                <Play size={24} className="fill-current" />
                                START GAME
                            </button>
                        ) : (
                            <div className="w-full py-4 bg-slate-100 text-slate-400 text-center font-medium rounded-xl border border-slate-200 flex items-center justify-center gap-2">
                                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                                Waiting for host to start...
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Lobby;
