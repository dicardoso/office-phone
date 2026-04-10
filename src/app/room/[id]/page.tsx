"use client";

import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { getSocket } from "@/lib/socket";
import WritingPhase from "@/components/Phases/WritingPhase";
import DrawingPhase from "@/components/Phases/DrawingPhase";
import GuessingPhase from "@/components/Phases/GuessingPhase";
import ResultsPhase from "@/components/Phases/ResultsPhase";

function RoomContent() {
  const params = useParams();
  const id = params?.id as string;
  const router = useRouter();

  const [room, setRoom] = useState<any>(null);
  const [socketId, setSocketId] = useState<string | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    const s = getSocket();
    const nickname = sessionStorage.getItem("office-phone-nick");

    // Persistent Player ID
    let playerId = localStorage.getItem("office-phone-pid");
    if (!playerId) {
      playerId = Math.random().toString(36).substring(2, 12);
      localStorage.setItem("office-phone-pid", playerId);
    }

    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }

    if (!nickname) {
      router.push("/");
      return;
    }

    const onConnect = () => setSocketId(s.id || null);
    const onRoomUpdate = (data: any) => {
      setRoom(data);
      const me = data.players.find((p: any) => p.playerId === playerId);
      if (me && !me.submitted) setHasSubmitted(false);
    };
    const onTimerUpdate = (val: number) => setTimeLeft(val);
    const onJoinError = (msg: string) => {
      alert(msg);
      router.push("/");
    };

    s.on("connect", onConnect);
    s.on("room-update", onRoomUpdate);
    s.on("timer-update", onTimerUpdate);
    s.on("join-error", onJoinError);

    if (s.connected) setSocketId(s.id || null);
    s.emit("join-room", { roomId: id, nickname, playerId });

    return () => {
      s.off("connect", onConnect);
      s.off("room-update", onRoomUpdate);
      s.off("timer-update", onTimerUpdate);
      s.off("join-error", onJoinError);
    };
  }, [id, router]);

  const handleStartGame = () => getSocket().emit("start-game", id);
  const handleSubmitTurn = (content: string, type: "text" | "image") => {
    setHasSubmitted(true);
    getSocket().emit("submit-turn", { roomId: id, content, type });
  };
  const handleUpdateSettings = (key: string, val: number) => {
    getSocket().emit("update-settings", { roomId: id, settings: { [key]: val } });
  };

  if (!room) return <div style={{ textAlign: 'center', padding: '100px' }}>Conectando...</div>;

  // Search by Player ID instead of Socket ID for stability
  const currentPid = typeof window !== 'undefined' ? localStorage.getItem("office-phone-pid") : null;
  const me = room.players.find((p: any) => p.playerId === currentPid);

  if (!me) return null;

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
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (hasSubmitted && room.status !== "RESULTS") {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column' }}>
        <TimerBar />
        <h2 style={{ fontSize: '2rem', marginBottom: '12px' }}>Aguardando os outros...</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          {room.players.map((p: any) => (
            <div key={p.playerId} style={{ width: '12px', height: '12px', borderRadius: '50%', background: p.submitted ? 'var(--primary)' : 'rgba(255,255,255,0.1)' }}></div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <main style={{ padding: '40px', minHeight: '100vh' }}>
      <TimerBar />
      {room.status === "WRITING" && <WritingPhase onSubmit={(txt) => handleSubmitTurn(txt, 'text')} />}
      {room.status === "DRAWING" && <DrawingPhase prompt={room.chains[(room.players.findIndex((p: any) => p.playerId === currentPid) + room.round - 1) % room.players.length].entries[room.round - 2].content} onSubmit={(img) => handleSubmitTurn(img, 'image')} />}
      {room.status === "GUESSING" && <GuessingPhase imageData={room.chains[(room.players.findIndex((p: any) => p.playerId === currentPid) + room.round - 1) % room.players.length].entries[room.round - 2].content} onSubmit={(txt) => handleSubmitTurn(txt, 'text')} />}
      {room.status === "RESULTS" && <ResultsPhase chains={room.chains} />}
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
