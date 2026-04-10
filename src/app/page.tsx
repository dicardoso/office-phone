"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const [nickname, setNickname] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const router = useRouter();

  const saveNick = () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("office-phone-nick", nickname);
    }
  };

  const handleCreateRoom = () => {
    if (!nickname) return alert("Digite um apelido!");
    saveNick();
    const newRoomId = Math.random().toString(36).substring(2, 7).toUpperCase();
    router.push(`/room/${newRoomId}`);
  };

  const handleJoinRoom = () => {
    console.log(nickname, roomCode)
    if (!nickname || !roomCode) return alert("Digite um apelido e o código da sala!");
    saveNick();
    router.push(`/room/${roomCode.toUpperCase()}`);
  };

  return (
    <main className="animate-fade" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', padding: '20px' }}>
      <div className="glass" style={{ width: '100%', maxWidth: '440px', padding: '48px', textAlign: 'center' }}>
        <h1 style={{ marginBottom: '12px', fontSize: '3rem', fontWeight: '900', color: 'var(--primary)' }}>
          Office Phone
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '40px', fontSize: '1.1rem' }}>Sua dose diária de caos criativo!</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ textAlign: 'left' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', marginLeft: '4px' }}>Como quer ser chamado?</label>
            <input
              className="input"
              style={{ width: '100%', marginTop: '4px', fontSize: '1.2rem' }}
              placeholder="Ex: Xúnio Jr."
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          </div>

          <div style={{ height: '1px', background: 'rgba(255,255,255,0.1)', margin: '10px 0' }}></div>

          <button className="btn btn-primary" onClick={handleCreateRoom} style={{ width: '100%', padding: '18px' }}>
            CRIAR SALA
          </button>

          <div style={{ position: 'relative', margin: '10px 0', textAlign: 'center' }}>
            <span style={{ background: 'var(--background)', padding: '0 12px', color: 'rgba(255,255,255,0.2)', fontSize: '0.8rem' }}>OU EXPERIMENTE UM CÓDIGO</span>
            <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: '1px', background: 'rgba(255,255,255,0.05)', zIndex: -1 }}></div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              className="input"
              style={{ flex: 1, textTransform: 'uppercase' }}
              placeholder="CÓDIGO"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
            />
            <button className="btn" style={{ background: 'rgba(255,255,255,0.05)', padding: '0 24px' }} onClick={handleJoinRoom}>
              ENTRAR
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
