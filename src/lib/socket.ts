import { io, Socket } from 'socket.io-client';
import { getToken } from './auth';

let chatSocket: Socket | null = null;
let notificationSocket: Socket | null = null;

function createSocket(namespace: string): Socket {
  const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
  return io(`${base}${namespace}`, {
    auth: { token: getToken() },
    transports: ['websocket', 'polling'],
    autoConnect: true,
  });
}

export function getSocket(): Socket {
  if (!chatSocket) chatSocket = createSocket('/chat');
  return chatSocket;
}

/** Private per-user notification stream. Never join a room on the client. */
export function getNotificationSocket(): Socket {
  if (!notificationSocket) notificationSocket = createSocket('/notifications');
  return notificationSocket;
}

export function disconnectSocket() {
  if (chatSocket) {
    chatSocket.disconnect();
    chatSocket = null;
  }
  if (notificationSocket) {
    notificationSocket.disconnect();
    notificationSocket = null;
  }
}
