import React, { useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { Play, Users, PenTool, X } from 'lucide-react';

const Home = ({ onJoinRoom }) => {
    const socket = useSocket();
    const [username, setUsername] = useState('');
    const [roomCode, setRoomCode] = useState('');
    const [showNameModal, setShowNameModal] = useState(false);
    const [modalUsername, setModalUsername] = useState('');
    const [pendingRoomCode, setPendingRoomCode] = useState('');

    const handleCreateRoom = () => {
        if (!username) return alert('Please enter a username');

        // Connect manually now
        if (!socket.connected) socket.connect();

        socket.emit('create_room', { username }, ({ roomId, room }) => {
            onJoinRoom(room, username);
        });
    };

    const handleJoinRoom = () => {
        if (!roomCode) return alert('Please enter room code');

        // If username is already provided, join directly
        if (username) {
            joinRoomWithUsername(roomCode, username);
        } else {
            // Show modal to get username
            setPendingRoomCode(roomCode);
            setShowNameModal(true);
        }
    };

    const joinRoomWithUsername = (code, name) => {
        // Connect manually now
        if (!socket.connected) socket.connect();

        socket.emit('join_room', { roomId: code, username: name }, ({ room, error }) => {
            if (error) return alert(error);
            onJoinRoom(room, name);
        });
    };

    const handleModalJoin = () => {
        if (!modalUsername.trim()) return alert('Please enter a username');

        setShowNameModal(false);
        joinRoomWithUsername(pendingRoomCode, modalUsername);
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">

            <div className="text-center mb-10 space-y-2">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 text-white shadow-lg mb-4 transform -rotate-6">
                    <PenTool size={32} />
                </div>
                <h1 className="text-5xl font-extrabold text-slate-900 tracking-tight">Draw & Guess</h1>
                <p className="text-slate-500 text-lg">Sketch, guess, and win in real-time!</p>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-slate-100">
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Display Name</label>
                        <input
                            type="text"
                            placeholder="Enter your name..."
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                        />
                    </div>

                    <div className="pt-4 border-t border-slate-100 mt-6"></div>

                    <button
                        onClick={handleCreateRoom}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 group"
                    >
                        <Play size={20} className="fill-current" />
                        Create New Room
                    </button>

                    <div className="relative my-6 text-center">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-slate-200"></div>
                        </div>
                        <span className="relative z-10 bg-white px-4 text-sm text-slate-400 font-medium">OR JOIN GAME</span>
                    </div>

                    <div className="flex gap-2">
                        <input
                            type="text"
                            placeholder="ROOM CODE"
                            className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-white transition-all uppercase font-mono tracking-wider"
                            value={roomCode}
                            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                        />
                        <button
                            onClick={handleJoinRoom}
                            className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-bold rounded-lg transition-all shadow-md hover:shadow-lg flex items-center gap-2"
                        >
                            <Users size={20} />
                            Join
                        </button>
                    </div>
                </div>
            </div>

            <div className="mt-8 text-slate-400 text-sm">
                Simple. Fast. Fun.
            </div>

            {/* Name Entry Modal */}
            {showNameModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fadeIn">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 relative animate-slideUp">
                        <button
                            onClick={() => setShowNameModal(false)}
                            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
                        >
                            <X size={24} />
                        </button>

                        <div className="text-center mb-6">
                            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-100 text-green-600 mb-4">
                                <Users size={28} />
                            </div>
                            <h2 className="text-2xl font-bold text-slate-900">Join Room</h2>
                            <p className="text-slate-500 mt-2">Enter your name to continue</p>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">Display Name</label>
                                <input
                                    type="text"
                                    placeholder="Enter your name..."
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-white transition-all"
                                    value={modalUsername}
                                    onChange={(e) => setModalUsername(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && handleModalJoin()}
                                    autoFocus
                                />
                            </div>

                            <button
                                onClick={handleModalJoin}
                                className="w-full py-3 bg-green-500 hover:bg-green-600 text-white font-bold rounded-lg transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                            >
                                <Users size={20} />
                                Join Room
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Home;
