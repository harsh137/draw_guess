import React, { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';

const SocketContext = createContext();

// Create socket instance outside component to avoid recreation
const getServerUrl = () => {
    return import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
}
const socket = io(getServerUrl(), {
    autoConnect: false // Don't connect automatically
});

export const useSocket = () => {
    return useContext(SocketContext);
};

export const SocketProvider = ({ children }) => {
    // We don't need state for the socket object itself anymore since it's static
    // but we might want to track connection status if needed.

    useEffect(() => {
        // Cleanup on unmount (only if needed, usually app lives forever)
        return () => {
            if (socket.connected) socket.disconnect();
        };
    }, []);

    return (
        <SocketContext.Provider value={socket}>
            {children}
        </SocketContext.Provider>
    );
};
