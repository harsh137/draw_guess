import React, { useRef, useEffect, useState } from 'react';
import { useSocket } from '../context/SocketContext';

const Canvas = ({ isDrawer }) => {
    const canvasRef = useRef(null);
    const socket = useSocket();
    const [isDrawing, setIsDrawing] = useState(false);
    const contextRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        canvas.width = 800 * 2;
        canvas.height = 600 * 2;
        canvas.style.width = "800px";
        canvas.style.height = "600px";

        const context = canvas.getContext("2d");
        context.scale(2, 2);
        context.lineCap = "round";
        context.strokeStyle = "black";
        context.lineWidth = 5;
        contextRef.current = context;
    }, []);

    useEffect(() => {
        if (!socket) return;

        socket.on('draw', ({ x, y, type, color, width }) => {
            const ctx = contextRef.current;
            if (type === 'start') {
                ctx.beginPath();
                ctx.moveTo(x, y);
            } else if (type === 'draw') {
                ctx.lineTo(x, y);
                ctx.stroke();
            } else if (type === 'end') {
                ctx.closePath();
            }
        });

        socket.on('clear_canvas', () => {
            const canvas = canvasRef.current;
            const ctx = contextRef.current;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        });

        return () => {
            socket.off('draw');
            socket.off('clear_canvas');
        };
    }, [socket]);

    const startDrawing = ({ nativeEvent }) => {
        if (!isDrawer) return;
        const { offsetX, offsetY } = nativeEvent;
        contextRef.current.beginPath();
        contextRef.current.moveTo(offsetX, offsetY);
        setIsDrawing(true);

        socket.emit('draw', { x: offsetX, y: offsetY, type: 'start' });
    };

    const finishDrawing = () => {
        if (!isDrawer) return;
        contextRef.current.closePath();
        setIsDrawing(false);
        socket.emit('draw', { type: 'end' });
    };

    const draw = ({ nativeEvent }) => {
        if (!isDrawing || !isDrawer) return;
        const { offsetX, offsetY } = nativeEvent;
        contextRef.current.lineTo(offsetX, offsetY);
        contextRef.current.stroke();

        socket.emit('draw', { x: offsetX, y: offsetY, type: 'draw' });
    };

    return (
        <canvas
            onMouseDown={startDrawing}
            onMouseUp={finishDrawing}
            onMouseMove={draw}
            onMouseLeave={finishDrawing} // Stop drawing if mouse leaves canvas
            ref={canvasRef}
            className="border-2 border-gray-400 bg-white shadow-lg rounded-lg cursor-crosshair"
        />
    );
};

export default Canvas;
