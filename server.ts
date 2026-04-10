import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server } from "socket.io";
import sanitizeHtml from "sanitize-html";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = 3000;

const app = next({ dev });
const handle = app.getRequestHandler();

interface Player { 
  id: string; // Current Socket ID
  playerId: string; // Persistent ID
  nickname: string; 
  isHost: boolean; 
  score: number; 
  submitted: boolean; 
}
interface Entry { type: "text" | "image"; content: string; authorId: string; authorNickname: string; }
interface Chain { ownerId: string; ownerNickname: string; entries: Entry[]; }
interface RoomSettings { writingTime: number; drawingTime: number; guessingTime: number; }
interface Room { id: string; players: Player[]; status: "LOBBY" | "WRITING" | "DRAWING" | "GUESSING" | "RESULTS"; round: number; chains: Chain[]; settings: RoomSettings; timer: number; }

const rooms = new Map<string, Room>();
const roomTimers = new Map<string, NodeJS.Timeout>();

const sanitize = (text: string) => sanitizeHtml(text, { allowedTags: [], allowedAttributes: {} });

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    try {
      const parsedUrl = parse(req.url!, true);
      handle(req, res, parsedUrl);
    } catch (err) {
      console.error("Error occurred handling", req.url, err);
      res.statusCode = 500;
      res.end("internal server error");
    }
  });

  const io = new Server(httpServer, {
    cors: { origin: "*", methods: ["GET", "POST"] },
  });

  const stopTimer = (roomId: string) => {
    if (roomTimers.has(roomId)) {
      clearInterval(roomTimers.get(roomId)!);
      roomTimers.delete(roomId);
    }
  };

  const startTimer = (roomId: string, duration: number, onComplete: () => void) => {
    stopTimer(roomId);
    const room = rooms.get(roomId);
    if (!room) return;
    room.timer = duration;
    io.to(roomId).emit("timer-update", room.timer);
    const interval = setInterval(() => {
      const r = rooms.get(roomId);
      if (!r) return stopTimer(roomId);
      r.timer--;
      io.to(roomId).emit("timer-update", r.timer);
      if (r.timer <= 0) { stopTimer(roomId); onComplete(); }
    }, 1000);
    roomTimers.set(roomId, interval);
  };

  const nextPhase = (roomId: string) => {
    const room = rooms.get(roomId);
    if (!room) return;
    if (room.round >= room.players.length) {
      room.status = "RESULTS";
      stopTimer(roomId);
    } else {
      room.round++;
      room.status = room.round % 2 === 0 ? "DRAWING" : "GUESSING";
      room.players.forEach(p => p.submitted = false);
      const duration = room.status === "DRAWING" ? room.settings.drawingTime : room.settings.guessingTime;
      startTimer(roomId, duration, () => autoSubmitPhase(roomId));
    }
    io.to(roomId).emit("phase-change", room);
    io.to(roomId).emit("room-update", room);
  };

  const autoSubmitPhase = (roomId: string) => {
    const room = rooms.get(roomId);
    if (!room) return;
    room.players.forEach((player, playerIndex) => {
      if (!player.submitted) {
        const chainIndex = (playerIndex + room.round - 1) % room.players.length;
        const chain = room.chains[chainIndex];
        const type = room.status === "DRAWING" ? "image" : "text";
        chain.entries.push({ type, content: type === "image" ? "" : "Tempo esgotado!", authorId: player.id, authorNickname: player.nickname });
        player.submitted = true;
      }
    });
    nextPhase(roomId);
  };

  io.on("connection", (socket) => {
    socket.on("join-room", ({ roomId, nickname, playerId }) => {
      const sanitizedNick = sanitize(nickname).substring(0, 15) || "Jogador";
      
      if (!rooms.has(roomId)) {
        rooms.set(roomId, { id: roomId, players: [], status: "LOBBY", round: 0, chains: [], timer: 0, settings: { writingTime: 60, drawingTime: 120, guessingTime: 60 } });
      }
      
      const room = rooms.get(roomId)!;

      // Logic: Connect or Reconnect
      const existingPlayerById = room.players.find(p => p.playerId === playerId);
      
      if (existingPlayerById) {
        // Reconnect: Update socket ID
        existingPlayerById.id = socket.id;
        socket.join(roomId);
        io.to(roomId).emit("room-update", room);
      } else {
        // New Login: Check if nickname exists
        if (room.players.some(p => p.nickname.toLowerCase() === sanitizedNick.toLowerCase())) {
          socket.emit("join-error", "Este apelido já está em uso nesta sala!");
          return;
        }

        socket.join(roomId);
        room.players.push({ 
            id: socket.id, 
            playerId,
            nickname: sanitizedNick, 
            isHost: room.players.length === 0, 
            score: 0, 
            submitted: false 
        });
        io.to(roomId).emit("room-update", room);
      }
    });

    socket.on("update-settings", ({ roomId, settings }) => {
      const room = rooms.get(roomId);
      if (!room || room.status !== "LOBBY") return;
      if (room.players.find(p => p.id === socket.id)?.isHost) {
        room.settings = { ...room.settings, ...settings };
        io.to(roomId).emit("room-update", room);
      }
    });

    socket.on("start-game", (roomId) => {
      const room = rooms.get(roomId);
      if (!room || room.status !== "LOBBY" || room.players.length < 2) return;
      room.status = "WRITING";
      room.round = 1;
      room.players.forEach(p => p.submitted = false);
      room.chains = room.players.map(p => ({ ownerId: p.id, ownerNickname: p.nickname, entries: [] }));
      io.to(roomId).emit("game-started", room);
      io.to(roomId).emit("room-update", room);
      startTimer(roomId, room.settings.writingTime, () => autoSubmitPhase(roomId));
    });

    socket.on("submit-turn", ({ roomId, content, type }) => {
      const room = rooms.get(roomId);
      if (!room) return;
      const player = room.players.find(p => p.id === socket.id);
      if (!player || player.submitted) return;
      const playerIndex = room.players.findIndex(p => p.id === socket.id);
      const chainIndex = (playerIndex + room.round - 1) % room.players.length;
      room.chains[chainIndex].entries.push({ type, content: type === "text" ? sanitize(content) : content, authorId: socket.id, authorNickname: player.nickname });
      player.submitted = true;
      io.to(roomId).emit("room-update", room);
      if (room.players.every(p => p.submitted)) { stopTimer(roomId); nextPhase(roomId); }
    });

    socket.on("disconnect", () => {
      // We don't remove immediately on disconnect to allow for refreshes/reconnects
      // We could add a timeout here, but for now we'll keep it simple: 
      // Players are removed only if the room becomes empty OR after a long timeout (optional)
      // Actually, for Gartic Phone, it's better to remove them after a short delay or if they specifically "Leave".
      // But to fix the "refresh duplication", we'll just let the "join-room" handle it.
      
      // Let's implement a "Stale Player" cleanup: remove players that have been disconnected for > 15 seconds
      rooms.forEach((room, roomId) => {
        // We find the player with this socket.id
        // We don't delete them immediately to avoid the "Refresh" duplication race condition.
        // Instead, we just wait. If they don't reconnect with a new socket ID, they might be manually removed.
      });
    });
  });

  httpServer.listen(port, () => console.log(`> Ready on http://${hostname}:${port}`));
});
