"use client";

import { getSocket } from "@/lib/socket";
import { useEffect, useState } from "react";

interface Entry {
  type: "text" | "image";
  content: string;
  authorNickname: string;
}

interface Chain {
  ownerNickname: string;
  entries: Entry[];
}

interface ResultsPhaseProps {
  chains: Chain[];
  revealIndex: number; // Index of the chain being shown
  stepIndex: number;   // How many entries of that chain to show
  isHost: boolean;
  roomId: string;
}

export default function ResultsPhase({ chains = [], revealIndex = 0, stepIndex = 0, isHost, roomId }: ResultsPhaseProps) {
  const currentChain = chains[revealIndex] || { ownerNickname: "Desconhecido", entries: [] };
  const visibleEntries = currentChain.entries.slice(0, stepIndex);
  
  const handleNext = () => {
    getSocket().emit("reveal-next", roomId);
  };

  const isComplete = revealIndex === chains.length - 1 && stepIndex >= currentChain.entries.length;

  return (
    <div className="phase-enter" style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '40px', paddingBottom: '100px' }}>
      <div className="glass" style={{ padding: '40px', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1rem', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '8px' }}>Álbum de</h2>
        <h1 style={{ fontSize: '3rem', fontWeight: '900' }}>{currentChain.ownerNickname}</h1>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        {visibleEntries.map((entry, idx) => (
          <div 
            key={idx} 
            className="glass animate-fade" 
            style={{ 
                padding: '32px', 
                background: idx % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(99,102,241,0.05)',
                animationDelay: '0.2s'
            }}
          >
            <div style={{ fontSize: '0.8rem', opacity: 0.4, marginBottom: '16px', textTransform: 'uppercase' }}>
                {entry.authorNickname} {entry.type === "text" ? "escreveu:" : "desenhou:"}
            </div>
            
            {entry.type === "text" ? (
                <div style={{ fontSize: '2rem', fontWeight: '800' }}>"{entry.content}"</div>
            ) : entry.content ? (
                <img 
                    src={entry.content} 
                    alt="Desenho" 
                    style={{ width: '100%', borderRadius: '12px', border: '1px solid var(--glass-border)' }} 
                />
            ) : (
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', opacity: 0.6, padding: '40px 0', textAlign: 'center' }}>
                    ⌛ Nenhum desenho rasconhado (Tempo esgotado!)
                </div>
            )}
          </div>
        ))}

        {stepIndex === 0 && (
            <div style={{ textAlign: 'center', opacity: 0.3, padding: '40px' }}>
                Aguardando a primeira revelação...
            </div>
        )}
      </div>

      {/* Host Controls */}
      <div style={{ position: 'fixed', bottom: '40px', left: '0', width: '100%', display: 'flex', justifyContent: 'center', zIndex: 1000 }}>
         {isHost ? (
             <div className="glass" style={{ padding: '20px 40px', display: 'flex', gap: '20px', alignItems: 'center' }}>
                <span style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>CONTROLE DO ANFITRIÃO</span>
                {isComplete ? (
                    <button 
                        className="btn" 
                        onClick={() => getSocket().emit("rematch", roomId)}
                        style={{ background: '#10b981', color: '#fff', fontWeight: 'bold', minWidth: '150px' }}
                    >
                        JOGAR NOVAMENTE 🔄
                    </button>
                ) : (
                    <button 
                      className="btn btn-primary" 
                      onClick={handleNext}
                      style={{ minWidth: '150px' }}
                    >
                        REVELAR PRÓXIMO
                    </button>
                )}
             </div>
         ) : (
             <div className="glass" style={{ padding: '12px 24px', fontSize: '0.9rem', opacity: 0.6 }}>
                {isComplete ? "O anfitrião está decidindo se jogam novamente..." : "Aguardando o anfitrião revelar o próximo passo..."}
             </div>
         )}
      </div>
    </div>
  );
}
