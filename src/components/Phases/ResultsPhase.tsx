"use client";

import { useState } from "react";

interface ResultsPhaseProps {
  chains: any[];
}

export default function ResultsPhase({ chains }: ResultsPhaseProps) {
  const [currentChainIndex, setCurrentChainIndex] = useState(0);
  const chain = chains[currentChainIndex];

  return (
    <div className="animate-fade" style={{ maxWidth: '800px', margin: '0 auto', width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <h2 style={{ fontSize: '1.8rem' }}>Álbum de <span style={{ color: 'var(--secondary)' }}>{chain.ownerNickname}</span></h2>
        <div style={{ display: 'flex', gap: '8px' }}>
            <button 
                className="btn" 
                style={{ padding: '8px 16px' }}
                disabled={currentChainIndex === 0}
                onClick={() => setCurrentChainIndex(v => v - 1)}
            >
                Anterior
            </button>
            <button 
                className="btn btn-primary" 
                style={{ padding: '8px 16px' }}
                disabled={currentChainIndex === chains.length - 1}
                onClick={() => setCurrentChainIndex(v => v + 1)}
            >
                Próximo Álbum
            </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {chain.entries.map((entry: any, index: number) => (
          <div key={index} className="glass animate-fade" style={{ padding: '24px', animationDelay: `${index * 0.1}s` }}>
            <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)', marginBottom: '12px' }}>
                {entry.authorNickname} {index === 0 ? "começou com:" : index % 2 === 1 ? "desenhou:" : "palpitou:"}
            </div>
            {entry.type === 'text' ? (
                <div style={{ fontSize: '1.5rem', fontWeight: '800', textAlign: 'center' }}>"{entry.content}"</div>
            ) : (
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <img src={entry.content} alt="Arte" style={{ maxWidth: '100%', maxHeight: '400px', borderRadius: '8px' }} />
                </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ marginTop: '40px', textAlign: 'center' }}>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>Jogar Novamente</button>
      </div>
    </div>
  );
}
