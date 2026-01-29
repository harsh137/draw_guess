import React, { useState, useEffect } from 'react';
import { SocketProvider, useSocket } from './context/SocketContext';
import Home from './pages/Home';
import Lobby from './pages/Lobby';
import Game from './pages/Game';

const AppContent = () => {
  const socket = useSocket();
  const [gameState, setGameState] = useState('home'); // home, lobby, game, results
  const [room, setRoom] = useState(null);
  const [username, setUsername] = useState('');
  const [winner, setWinner] = useState(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('room_update', (updatedRoom) => {
      setRoom(updatedRoom);
      if (updatedRoom.gameState.isRunning) {
        setGameState('game');
      } else if (gameState !== 'game' && gameState !== 'results') {
        // Move to lobby if room exists and game hasn't started
        setGameState('lobby');
      }
    });

    return () => {
      socket.off('room_update');
    };
  }, [socket, gameState]);

  const handleJoinRoom = (roomData, user) => {
    setRoom(roomData);
    setUsername(user);
    setGameState('lobby');
  };

  const handleGameOver = (players) => {
    // Find winner(s)
    const sorted = [...players].sort((a, b) => b.score - a.score);
    setWinner(sorted);
    setGameState('results');
  };

  const handleBackToHome = () => {
    setGameState('home');
    setRoom(null);
    setWinner(null);
    // reload to clear socket state clean
    window.location.reload();
  }

  if (gameState === 'home') {
    return <Home onJoinRoom={handleJoinRoom} />;
  }

  if (gameState === 'lobby' && room) {
    return <Lobby room={room} username={username} />;
  }

  if (gameState === 'game' && room) {
    return <Game room={room} username={username} onGameOver={handleGameOver} />;
  }

  if (gameState === 'results' && winner) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
        <h1 className="text-6xl font-extrabold mb-8 drop-shadow-lg">Game Over!</h1>
        <div className="bg-white text-gray-800 p-8 rounded-2xl shadow-2xl w-full max-w-md">
          <h2 className="text-3xl font-bold mb-6 text-center text-yellow-500">🏆 Leaderboard</h2>
          <ul className="space-y-4">
            {winner.map((p, i) => (
              <li key={p.id} className={`flex justify-between items-center p-4 rounded-lg border-2 ${i === 0 ? 'border-yellow-400 bg-yellow-50' : 'border-gray-100'}`}>
                <div className="flex items-center gap-3">
                  <span className={`font-bold text-xl ${i === 0 ? 'text-yellow-500' : 'text-gray-400'}`}>#{i + 1}</span>
                  <span className="font-bold text-lg">{p.username}</span>
                </div>
                <span className="font-bold text-2xl text-green-600">{p.score} pts</span>
              </li>
            ))}
          </ul>
          <button onClick={handleBackToHome} className="mt-8 w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition transform hover:scale-105">
            Back to Home
          </button>
        </div>
      </div>
    )
  }

  return <div className="flex justify-center items-center h-screen">Loading...</div>;
};

function App() {
  return (
    <SocketProvider>
      <AppContent />
    </SocketProvider>
  );
}

export default App;
