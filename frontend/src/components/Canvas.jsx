import React, { useRef, useEffect, useState } from 'react';
import { useSocket } from '../context/SocketContext';

const Canvas = ({ isDrawer, color = '#000000', lineWidth = 5, tool = 'pen' }) => {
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
        context.strokeStyle = color;
        context.lineWidth = lineWidth;
        contextRef.current = context;
    }, []);

    // Update context when tool settings change
    useEffect(() => {
        if (!contextRef.current) return;
        const ctx = contextRef.current;

        // If eraser, use white color; otherwise use selected color
        ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : color;
        ctx.lineWidth = lineWidth;
    }, [color, lineWidth, tool]);

    useEffect(() => {
        if (!socket) return;

        socket.on('draw', ({ x, y, type, color: drawColor, width }) => {
            const ctx = contextRef.current;

            if (type === 'start') {
                ctx.beginPath();
                ctx.moveTo(x, y);
                // Set color and width for this stroke
                if (drawColor) ctx.strokeStyle = drawColor;
                if (width) ctx.lineWidth = width;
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
        const ctx = contextRef.current;

        ctx.beginPath();
        ctx.moveTo(offsetX, offsetY);
        setIsDrawing(true);

        const drawColor = tool === 'eraser' ? '#FFFFFF' : color;
        socket.emit('draw', { x: offsetX, y: offsetY, type: 'start', color: drawColor, width: lineWidth });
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
        const ctx = contextRef.current;

        ctx.lineTo(offsetX, offsetY);
        ctx.stroke();

        const drawColor = tool === 'eraser' ? '#FFFFFF' : color;
        socket.emit('draw', { x: offsetX, y: offsetY, type: 'draw', color: drawColor, width: lineWidth });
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
