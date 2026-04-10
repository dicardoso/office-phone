"use client";

import { useState } from "react";

interface WritingPhaseProps {
  onSubmit: (text: string) => void;
}

export default function WritingPhase({ onSubmit }: WritingPhaseProps) {
  const [text, setText] = useState("");

  return (
    <div className="animate-fade" style={{ textAlign: 'center' }}>
      <h2 style={{ marginBottom: '24px', fontSize: '1.8rem' }}>O que está na sua cabeça?</h2>
      <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '32px' }}>Escreva uma frase engraçada ou um objeto para alguém desenhar.</p>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '500px', margin: '0 auto' }}>
        <input 
            className="input" 
            style={{ fontSize: '1.2rem', padding: '20px' }} 
            placeholder="Ex: Um elefante andando de skate..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && text && onSubmit(text)}
        />
        <button 
            className="btn btn-primary" 
            style={{ padding: '20px' }}
            disabled={!text}
            onClick={() => onSubmit(text)}
        >
            Confirmar Ideia
        </button>
      </div>
    </div>
  );
}
