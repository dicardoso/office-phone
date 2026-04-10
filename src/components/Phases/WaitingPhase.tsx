"use client";

interface Player {
  id: string;
  nickname: string;
  submitted: boolean;
}

interface WaitingPhaseProps {
  players: Player[];
  status: string;
}

export default function WaitingPhase({ players, status }: WaitingPhaseProps) {
  const pendingCount = players.filter(p => !p.submitted).length;

  return (
    <div className="phase-enter" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', textAlign: 'center' }}>
      <div className="glass" style={{ padding: '60px', maxWidth: '500px', width: '100%' }}>
        <div style={{ position: 'relative', width: '80px', height: '80px', margin: '0 auto 30px' }}>
            <div className="pulse-animation" style={{ position: 'absolute', width: '100%', height: '100%', border: '4px solid var(--primary)', borderRadius: '50%' }}></div>
            <div style={{ position: 'absolute', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
                {status === "DRAWING" ? "🎨" : "✍️"}
            </div>
        </div>

        <h2 style={{ fontSize: '2rem', fontWeight: '800', marginBottom: '16px' }}>
            {pendingCount === 0 ? "Tudo pronto!" : `Aguardando ${pendingCount} jogador${pendingCount > 1 ? 'es' : ''}...`}
        </h2>
        
        <p style={{ color: 'rgba(255,255,255,0.4)', marginBottom: '40px' }}>
            {status === "DRAWING" ? "Os artistas estão nos retoques finais!" : "Alguém está caprichando na frase!"}
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '12px' }}>
            {players.map(p => (
                <div key={p.id} style={{ 
                    padding: '8px 16px', 
                    borderRadius: '50px', 
                    fontSize: '0.8rem', 
                    fontWeight: 'bold',
                    background: p.submitted ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.05)',
                    color: p.submitted ? '#10b981' : 'rgba(255,255,255,0.3)',
                    transition: 'all 0.3s ease'
                }}>
                    {p.submitted ? '✓ ' : '... '}{p.nickname}
                </div>
            ))}
        </div>
      </div>

      <style jsx>{`
        @keyframes pulse {
            0% { transform: scale(1); opacity: 1; }
            100% { transform: scale(1.5); opacity: 0; }
        }
        .pulse-animation {
            animation: pulse 2s infinite;
        }
      `}</style>
    </div>
  );
}
