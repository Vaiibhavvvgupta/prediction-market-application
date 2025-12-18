// src/realtime.ts
import { Server } from "socket.io";
import type { Server as HTTPServer } from "http";

let io: Server;

export function initRealtime(httpServer: HTTPServer) {
  io = new Server(httpServer, { cors: { origin: "*"} });

  io.on("connection", (socket) => {
    // join rooms to keep traffic scoped
    socket.on("subscribe:market", (questionId: number) => socket.join(`market:${questionId}`));
    socket.on("unsubscribe:market", (questionId: number) => socket.leave(`market:${questionId}`));
    socket.on("subscribe:user", (userId: number) => socket.join(`user:${userId}`));
    socket.on("unsubscribe:user", (userId: number) => socket.leave(`user:${userId}`));
  });

  return io;
}

// broadcast helpers
export function emitMarketPrices(questionId: number, payload: any) {
  io?.to(`market:${questionId}`).emit("market:prices", payload);
}
export function emitTrade(questionId: number, payload: any) {
  io?.to(`market:${questionId}`).emit("trade", payload);
}
export function emitOrderUpdate(userId: number, payload: any) {
  io?.to(`user:${userId}`).emit("order:update", payload);
}
