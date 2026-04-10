"use client";

import { useEffect, useRef, useState } from "react";

interface DrawingCanvasProps {
  onSave: (dataUrl: string) => void;
  prompt?: string;
}

export default function DrawingCanvas({ onSave, prompt }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState("#ffffff");
  const [brushSize, setBrushSize] = useState(5);
  const [tool, setTool] = useState<"pencil" | "eraser">("pencil");
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const parent = canvas.parentElement;
    if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
    }
    
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Save initial state
    setHistory([canvas.toDataURL()]);
  }, []);

  const saveToHistory = () => {
    const canvas = canvasRef.current;
    if (canvas) {
        setHistory(prev => [...prev.slice(-19), canvas.toDataURL()]); // Keep last 20 states
    }
  };

  const undo = () => {
    if (history.length <= 1) return;
    
    const newHistory = [...history];
    newHistory.pop(); // Remove current
    const prevState = newHistory[newHistory.length - 1];
    
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx && prevState) {
        const img = new Image();
        img.src = prevState;
        img.onload = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
        };
        setHistory(newHistory);
    }
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    draw(e);
  };

  const stopDrawing = () => {
    if (isDrawing) {
        setIsDrawing(false);
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext("2d");
            if (ctx) ctx.beginPath();
            saveToHistory();
        }
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const rect = canvas.getBoundingClientRect();
    let x, y;

    if ("touches" in e) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }

    ctx.strokeStyle = tool === "eraser" ? "#1e293b" : color;
    ctx.lineWidth = brushSize;
    
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      saveToHistory();
    }
  };

  const colors = ["#ffffff", "#ef4444", "#f97316", "#f59e0b", "#10b981", "#3b82f6", "#6366f1", "#8b5cf6", "#ec4899"];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', height: '100%' }}>
      {prompt && (
        <div className="glass" style={{ padding: '12px 20px', textAlign: 'center', background: 'rgba(99,102,241,0.2)' }}>
            <span style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.5)', display: 'block' }}>Desenhe:</span>
            <strong style={{ fontSize: '1.2rem' }}>{prompt}</strong>
        </div>
      )}

      <div style={{ flex: 1, position: 'relative', minHeight: '400px', cursor: 'crosshair' }}>
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseUp={stopDrawing}
          onMouseMove={draw}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchEnd={stopDrawing}
          onTouchMove={draw}
          className="glass"
          style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
        />
      </div>

      <div className="glass" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
            {colors.map(c => (
                <button 
                   key={c}
                   onClick={() => { setColor(c); setTool("pencil"); }}
                   style={{ 
                       width: '32px', 
                       height: '32px', 
                       borderRadius: '8px', 
                       background: c, 
                       border: color === c && tool === "pencil" ? '3px solid white' : 'none',
                       cursor: 'pointer'
                   }}
                />
            ))}
            <button 
                onClick={() => setTool("eraser")}
                style={{ 
                    width: '32px', 
                    height: '32px', 
                    borderRadius: '8px', 
                    background: '#1e293b', 
                    border: tool === "eraser" ? '3px solid var(--primary)' : '1px solid var(--glass-border)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}
            >
                🧽
            </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '0.8rem', opacity: 0.6 }}>Tamanho:</span>
            <input 
                type="range" min="1" max="50" value={brushSize} 
                onChange={(e) => setBrushSize(parseInt(e.target.value))}
                style={{ width: '100px' }}
            />
            <button className="btn" style={{ background: 'rgba(255,255,255,0.05)' }} onClick={undo} disabled={history.length <= 1}>Desfazer</button>
            <button className="btn" style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444' }} onClick={handleClear}>Limpar</button>
            <button className="btn btn-primary" onClick={() => onSave(canvasRef.current?.toDataURL() || "")}>Enviar</button>
        </div>
      </div>
    </div>
  );
}
