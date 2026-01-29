import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext';

const Chat = ({ messages, username, isDrawer }) => {
    const socket = useSocket();
    const [input, setInput] = useState('');
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const sendMessage = (e) => {
        e.preventDefault();
        if (input.trim() && !isDrawer) {
            socket.emit('send_message', { message: input, username });
            setInput('');
        }
    };

    return (
        <div className="flex flex-col h-full bg-white rounded-lg shadow-md border border-gray-200 max-h-[600px]">
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {messages.map((msg, idx) => (
                    <div key={idx} className={`p-2 rounded-lg text-sm ${msg.type === 'system'
                            ? 'bg-blue-100 text-blue-800 text-center font-bold'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                        {msg.type !== 'system' && <span className="font-bold mr-1">{msg.username}:</span>}
                        {msg.text}
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>
            <form onSubmit={sendMessage} className="p-2 border-t border-gray-200">
                <input
                    type="text"
                    placeholder={isDrawer ? "Drawing... (Chat disabled)" : "Type your guess..."}
                    className="w-full p-2 border rounded focus:outline-none focus:border-blue-500 disabled:bg-gray-100"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={isDrawer}
                />
            </form>
        </div>
    );
};

export default Chat;
