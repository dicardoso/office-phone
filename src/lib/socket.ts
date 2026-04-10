import { io, Socket } from "socket.io-client";

let socket: Socket;

export const getSocket = () => {
  if (!socket) {
    // Usa a origem atual da página (seu IP) para que o colega conecte no lugar certo
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    socket = io(origin);
  }
  return socket;
};
