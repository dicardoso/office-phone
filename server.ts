import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server } from "socket.io";
import sanitizeHtml from "sanitize-html";
import os from "os";

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const port = 3000;

const app = next({ dev });
const handle = app.getRequestHandler();

// Helper to get local network IP
function getLocalIp() {
  const interfaces = os.networkInterfaces();
  const candidates: string[] = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]!) {
      if (iface.family === "IPv4" && !iface.internal) {
        // Prioritize physical network IPs (172.16 is yours)
        if (iface.address.startsWith("172.16")) return iface.address;
        candidates.push(iface.address);
      }
    }
  }
  return candidates[0] || "localhost";
}

interface Player {
  id: string;
  playerId: string;
  nickname: string;
  isHost: boolean;
  score: number;
  submitted: boolean;
}
interface Entry { type: "text" | "image"; content: string; authorId: string; authorNickname: string; }
interface Chain { ownerId: string; ownerNickname: string; entries: Entry[]; }
interface RoomSettings { writingTime: number; drawingTime: number; guessingTime: number; }

interface Room {
  id: string;
  players: Player[];
  status: "LOBBY" | "WRITING" | "DRAWING" | "GUESSING" | "RESULTS";
  round: number;
  chains: Chain[];
  settings: RoomSettings;
  timer: number;
  revealIndex: number; // Current chain index being shown
  stepIndex: number;   // Current entry index within that chain
}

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
    maxHttpBufferSize: 1e8, // 100 MB - Permite enviar desenhos grandes em telas HD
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
      room.revealIndex = 0;
      room.stepIndex = 0;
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
        rooms.set(roomId, { id: roomId, players: [], status: "LOBBY", round: 0, chains: [], timer: 0, revealIndex: 0, stepIndex: 0, settings: { writingTime: 30, drawingTime: 30, guessingTime: 30 } });
      }

      const room = rooms.get(roomId)!;
      const existingPlayerById = room.players.find(p => p.playerId === playerId);

      if (existingPlayerById) {
        existingPlayerById.id = socket.id;
        socket.join(roomId);
        io.to(roomId).emit("room-update", room);
      } else {
        if (room.players.some(p => p.nickname.toLowerCase() === sanitizedNick.toLowerCase())) {
          socket.emit("join-error", "Este apelido já está em uso nesta sala!");
          return;
        }
        socket.join(roomId);
        room.players.push({ id: socket.id, playerId, nickname: sanitizedNick, isHost: room.players.length === 0, score: 0, submitted: false });
        io.to(roomId).emit("room-update", room);
      }
    });

    socket.on("reveal-next", (roomId) => {
      const room = rooms.get(roomId);
      if (!room || room.status !== "RESULTS") return;

      const host = room.players.find(p => p.id === socket.id);
      if (!host?.isHost) return;

      const currentChain = room.chains[room.revealIndex];
      if (room.stepIndex < currentChain.entries.length) {
        room.stepIndex++;
      } else {
        if (room.revealIndex < room.chains.length - 1) {
          room.revealIndex++;
          room.stepIndex = 0;
        } else {
          // All reveal finished? Optional: restart or just stay
        }
      }
      io.to(roomId).emit("room-update", room);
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

    socket.on("submit-turn", ({ roomId, playerId, content, type }) => {
      console.log(`[submit-turn] Event received! playerId=${playerId}, roomId=${roomId}, type=${type}`);
      const room = rooms.get(roomId);
      if (!room) {
        console.log(`[submit-turn] Error: Room ${roomId} not found!`);
        return;
      }

      const player = room.players.find(p => p.playerId === playerId);
      if (!player) {
        console.log(`[submit-turn] Error: Player not found for playerId ${playerId}. Existing players:`, room.players.map(p => ({ nick: p.nickname, pid: p.playerId })));
        return;
      }

      if (player.submitted) {
        console.log(`[submit-turn] Error: Player ${player.nickname} already submitted.`);
        return;
      }

      const playerIndex = room.players.findIndex(p => p.playerId === playerId);
      const chainIndex = (playerIndex + room.round - 1) % room.players.length;

      try {
        console.log(`[submit-turn] Content received. Length: ${content?.length}. Pushing to chain ${chainIndex}.`);
        room.chains[chainIndex].entries.push({
          type,
          content: type === "text" ? sanitize(content) : content,
          authorId: playerId,
          authorNickname: player.nickname
        });

        player.submitted = true;
        io.to(roomId).emit("room-update", room);

        if (room.players.every(p => p.submitted)) {
          console.log(`[submit-turn] All submitted. Proceeding to next phase.`);
          stopTimer(roomId);
          nextPhase(roomId);
        }
      } catch (err) {
        console.log(`[submit-turn] CRITICAL ERROR:`, err);
      }
    });

    socket.on("leave-room", (roomId) => {
      const room = rooms.get(roomId);
      if (!room) return;

      room.players = room.players.filter(p => p.id !== socket.id);
      if (room.players.length === 0) {
        rooms.delete(roomId);
      } else {
        if (!room.players.some(p => p.isHost)) {
          room.players[0].isHost = true;
        }
        io.to(roomId).emit("room-update", room);
      }
      socket.leave(roomId);
    });

    socket.on("rematch", (roomId) => {
      const room = rooms.get(roomId);
      if (!room || room.status !== "RESULTS") return;

      const host = room.players.find(p => p.id === socket.id);
      if (!host?.isHost) return;

      room.status = "LOBBY";
      room.round = 0;
      room.chains = [];
      room.timer = 0;
      room.revealIndex = 0;
      room.stepIndex = 0;
      room.players.forEach(p => { p.submitted = false; });
      io.to(roomId).emit("room-update", room);
    });

    socket.on("disconnect", () => { });
  });

  const ip = getLocalIp();
  httpServer.listen(port, hostname, () => {
    console.log("\n===========================================");
    console.log(`🚀 OFFICE PHONE RODANDO NA REDE!`);
    console.log(`🏠 Acesso Local: http://localhost:${port}`);
    console.log(`🌐 Jogue com colegas: http://${ip}:${port}`);
    console.log("===========================================\n");
  });
});
