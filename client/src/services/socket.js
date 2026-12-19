import { io } from 'socket.io-client';
import { tokenStore } from './api';

// One shared connection per signed-in session. Pages subscribe to events and unsubscribe on unmount.
let socket = null;

export function getSocket() {
  const token = tokenStore.get();
  if (!token) return null;
  if (!socket) {
    // In development the Vite proxy handles /socket.io. In production set VITE_SOCKET_URL to the API origin.
    socket = io(import.meta.env.VITE_SOCKET_URL || undefined, { auth: { token }, transports: ['websocket', 'polling'], reconnectionAttempts: 20 });
  }
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
