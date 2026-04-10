"use client";

import { useState } from "react";

interface GuessingPhaseProps {
  imageData: string;
  onSubmit: (guess: string) => void;
}

export default function GuessingPhase({ imageData, onSubmit }: GuessingPhaseProps) {
  const [guess, setGuess] = useState("");

  return (
    <div className="animate-fade" style={{ textAlign: 'center' }}>
      <h2 style={{ marginBottom: '24px', fontSize: '1.8rem' }}>O que é isso?</h2>
      
      <div style={{ marginBottom: '32px', display: 'flex', justifyContent: 'center' }}>
        {imageData ? (
            <img 
                src={imageData} 
                alt="Desenho misterioso" 
                className="glass"
                style={{ maxWidth: '100%', maxHeight: '400px', borderRadius: '12px' }}
            />
        ) : (
            <div className="glass" style={{ padding: '40px', width: '100%', maxWidth: '100%', borderRadius: '12px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444', fontWeight: 'bold' }}>
                ⌛ Vish, o jogador não desenhou a tempo! Tente adivinhar: "Nada"
            </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '500px', margin: '0 auto' }}>
        <input 
            className="input" 
            style={{ fontSize: '1.2rem', padding: '20px' }} 
            placeholder="Seu palpite..."
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && guess && onSubmit(guess)}
        />
        <button 
            className="btn btn-primary" 
            style={{ padding: '20px' }}
            disabled={!guess}
            onClick={() => onSubmit(guess)}
        >
            Confirmar Palpite
        </button>
      </div>
    </div>
  );
}
