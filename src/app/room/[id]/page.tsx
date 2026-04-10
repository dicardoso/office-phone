"use client";

import { useEffect, useState, Suspense, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { getSocket } from "@/lib/socket";
import WritingPhase from "@/components/Phases/WritingPhase";
import DrawingPhase from "@/components/Phases/DrawingPhase";
import GuessingPhase from "@/components/Phases/GuessingPhase";
import ResultsPhase from "@/components/Phases/ResultsPhase";
import WaitingPhase from "@/components/Phases/WaitingPhase";

function RoomContent() {
  const params = useParams();
  const id = params?.id as string;
  const router = useRouter();
  
  const [room, setRoom] = useState<any>(null);
  const [socketId, setSocketId] = useState<string | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [localPlayerId, setLocalPlayerId] = useState<string | null>(null);
  
  // States for name entry
  const [nickname, setNickname] = useState<string | null>(null);
  const [tempNick, setTempNick] = useState("");
  const [showNameEntry, setShowNameEntry] = useState(false);

  useEffect(() => {
    // Initial load of nick and pid
    if (typeof window !== "undefined") {
        const storedNick = sessionStorage.getItem("office-phone-nick");
        let pid = localStorage.getItem("office-phone-pid");
        if (!pid) {
            pid = Math.random().toString(36).substring(2, 12);
            localStorage.setItem("office-phone-pid", pid);
        }
        setLocalPlayerId(pid);
        
        if (storedNick) {
            setNickname(storedNick);
        } else {
            setShowNameEntry(true);
        }
    }
  }, []);

  useEffect(() => {
    if (!nickname || !localPlayerId) return;

    const s = getSocket();
    
    if (window.location.search) {
        window.history.replaceState({}, '', window.location.pathname);
    }

    const onConnect = () => {
        setSocketId(s.id || null);
        s.emit("join-room", { roomId: id, nickname, playerId: localPlayerId });
    };

    const onRoomUpdate = (data: any) => {
      setRoom(data);
      const me = data.players.find((p: any) => p.playerId === localPlayerId);
      if (me && !me.submitted) setHasSubmitted(false);
    };

    const onTimerUpdate = (val: number) => setTimeLeft(val);
    const onJoinError = (msg: string) => {
        alert(msg);
        sessionStorage.removeItem("office-phone-nick");
        setNickname(null);
        setShowNameEntry(true);
    };

    s.on("connect", onConnect);
    s.on("room-update", onRoomUpdate);
    s.on("timer-update", onTimerUpdate);
    s.on("join-error", onJoinError);

    if (s.connected) {
        setSocketId(s.id || null);
        s.emit("join-room", { roomId: id, nickname, playerId: localPlayerId });
    }

    return () => {
      s.off("connect", onConnect);
      s.off("room-update", onRoomUpdate);
      s.off("timer-update", onTimerUpdate);
      s.off("join-error", onJoinError);
    };
  }, [id, nickname, localPlayerId]);

  const handleJoinWithName = () => {
      if (!tempNick.trim()) return alert("Digite um nome!");
      sessionStorage.setItem("office-phone-nick", tempNick.trim());
      setNickname(tempNick.trim());
      setShowNameEntry(false);
  };

  const handleStartGame = () => getSocket().emit("start-game", id);
  const handleSubmitTurn = (content: string, type: "text" | "image") => {
    setHasSubmitted(true);
    getSocket().emit("submit-turn", { roomId: id, playerId: localPlayerId, content, type });
  };
  const handleUpdateSettings = (key: string, val: number) => {
    getSocket().emit("update-settings", { roomId: id, settings: { [key]: val } });
  };
  const handleLeaveRoom = () => {
    if (confirm("Quer mesmo abandonar a sala?")) {
        getSocket().emit("leave-room", id);
        router.push("/");
    }
  };

  if (showNameEntry) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', padding: '20px' }}>
            <div className="glass phase-enter" style={{ width: '100%', maxWidth: '400px', padding: '40px', textAlign: 'center' }}>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '24px', fontWeight: '800' }}>Você foi convidado para a sala <span style={{ color: 'var(--primary)' }}>{id}</span></h2>
                <p style={{ color: 'rgba(255,255,255,0.4)', marginBottom: '32px' }}>Como os outros devem te chamar?</p>
                <input 
                    className="input" 
                    style={{ width: '100%', marginBottom: '24px', fontSize: '1.2rem' }} 
                    placeholder="Seu apelido..." 
                    autoFocus
                    value={tempNick}
                    onChange={(e) => setTempNick(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleJoinWithName()}
                />
                <button className="btn btn-primary" style={{ width: '100%', padding: '16px' }} onClick={handleJoinWithName}>ENTRAR NA SALA</button>
            </div>
        </div>
    );
  }

  if (!room) return <div style={{ textAlign: 'center', padding: '100px', fontSize: '1.2rem', color: 'rgba(255,255,255,0.4)' }}>Carregando sala...</div>;

  const me = room.players.find((p: any) => p.playerId === localPlayerId);
  if (!me) return <div style={{ textAlign: 'center', padding: '100px' }}>Sincronizando...</div>;

  const TimerBar = () => {
    if (room.status === "LOBBY" || room.status === "RESULTS") return null;
    const maxTime = room.status === "DRAWING" ? room.settings.drawingTime : room.status === "WRITING" ? room.settings.writingTime : room.settings.guessingTime;
    const percentage = (timeLeft / maxTime) * 100;
    return (
      <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '8px', background: 'rgba(255,255,255,0.05)', zIndex: 2000 }}>
        <div style={{ width: `${percentage}%`, height: '100%', background: timeLeft < 10 ? '#ef4444' : '#f59e0b', transition: 'width 1s linear' }}></div>
      </div>
    );
  };

  if (room.status === "LOBBY") {
    return (
      <main className="animate-fade" style={{ display: 'flex', height: '100vh', padding: '20px', gap: '20px' }}>
        <div className="glass" style={{ width: '280px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto' }}>
            <h3 style={{ fontSize: '0.9rem', opacity: 0.5, textTransform: 'uppercase', letterSpacing: '1px' }}>Jogadores ({room.players.length})</h3>
            {room.players.map((p: any) => (
              <div key={p.playerId} className="glass" style={{ 
                padding: '12px', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '12px',
                background: p.playerId === me.playerId ? 'rgba(99,102,241,0.1)' : 'rgba(255,255,255,0.02)',
                border: p.playerId === me.playerId ? '1px solid var(--primary)' : '1px solid transparent'
              }}>
                <div style={{ width: '36px', height: '36px', background: p.isHost ? '#f59e0b' : '#6366f1', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>{p.nickname[0]}</div>
                <div style={{ flex: 1, fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.nickname}</div>
                {p.isHost && <span title="Anfitrião">👑</span>}
              </div>
            ))}
        </div>

        <div className="glass" style={{ flex: 1, padding: '48px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            <div style={{ maxWidth: '600px', width: '100%' }}>
                <h1 style={{ fontSize: '3.5rem', fontWeight: '900', marginBottom: '8px' }}>Sala <span style={{ color: 'var(--primary)' }}>{id}</span></h1>
                <p style={{ color: 'rgba(255,255,255,0.4)', marginBottom: '48px' }}>Mande esse código para seus amigos para começar o caos!</p>

                <div className="glass" style={{ padding: '32px', background: 'rgba(255,255,255,0.02)', marginBottom: '40px', textAlign: 'left' }}>
                    <h2 style={{ fontSize: '1.2rem', marginBottom: '24px', fontWeight: '800' }}>Configurações da Partida</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px' }}>
                        <div>
                            <label style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', display: 'block', marginBottom: '8px' }}>ESCRITA (S)</label>
                            <input disabled={!me.isHost} type="number" className="input" style={{ width: '100%' }} value={room.settings.writingTime} onChange={(e) => handleUpdateSettings('writingTime', parseInt(e.target.value))} />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', display: 'block', marginBottom: '8px' }}>DESENHO (S)</label>
                            <input disabled={!me.isHost} type="number" className="input" style={{ width: '100%' }} value={room.settings.drawingTime} onChange={(e) => handleUpdateSettings('drawingTime', parseInt(e.target.value))} />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', display: 'block', marginBottom: '8px' }}>PALPITE (S)</label>
                            <input disabled={!me.isHost} type="number" className="input" style={{ width: '100%' }} value={room.settings.guessingTime} onChange={(e) => handleUpdateSettings('guessingTime', parseInt(e.target.value))} />
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
                    <button className="btn" style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8' }} onClick={() => { navigator.clipboard.writeText(id); alert("Código copiado!"); }}>COPIAR CÓDIGO</button>
                    {me.isHost && (
                        <button className="btn btn-primary" style={{ padding: '16px 48px', fontSize: '1.2rem' }} onClick={handleStartGame} disabled={room.players.length < 2}>
                            COMEÇAR JOGO
                        </button>
                    )}
                    <button className="btn" style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444' }} onClick={handleLeaveRoom}>SAIR DA SALA</button>
                </div>
            </div>
        </div>
      </main>
    );
  }

  return (
    <main style={{ padding: '40px', minHeight: '100vh' }}>
        <TimerBar />
        {room.status === "WRITING" && (
            hasSubmitted ? <WaitingPhase players={room.players} status="WRITING" /> : <WritingPhase onSubmit={(txt) => handleSubmitTurn(txt, 'text')} />
        )}
        {room.status === "DRAWING" && (
            hasSubmitted ? <WaitingPhase players={room.players} status="DRAWING" /> : (
                <DrawingPhase 
                    prompt={room.chains[(room.players.findIndex((p: any) => p.playerId === localPlayerId) + room.round - 1) % room.players.length].entries[room.round - 2].content} 
                    onSubmit={(img) => handleSubmitTurn(img, 'image')} 
                />
            )
        )}
        {room.status === "GUESSING" && (
            hasSubmitted ? <WaitingPhase players={room.players} status="GUESSING" /> : (
                <GuessingPhase 
                    imageData={room.chains[(room.players.findIndex((p: any) => p.playerId === localPlayerId) + room.round - 1) % room.players.length].entries[room.round - 2].content} 
                    onSubmit={(txt) => handleSubmitTurn(txt, 'text')} 
                />
            )
        )}
        {room.status === "RESULTS" && (
            <ResultsPhase 
                chains={room.chains} 
                revealIndex={room.revealIndex} 
                stepIndex={room.stepIndex} 
                isHost={me.isHost} 
                roomId={id} 
            />
        )}
        
        {room.status !== "LOBBY" && (
            <button 
                className="btn" 
                style={{ position: 'fixed', top: '24px', right: '24px', zIndex: 3000, background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', fontSize: '0.8rem', padding: '8px 16px' }} 
                onClick={handleLeaveRoom}
            >
                🏃‍♂️ Sair da Sala
            </button>
        )}
    </main>
  );
}

export default function RoomPage() {
    return (
        <Suspense fallback={<div>Carregando...</div>}>
            <RoomContent />
        </Suspense>
    );
}
