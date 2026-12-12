import { io } from 'socket.io-client';
import { API_ORIGIN } from './axiosClient';

let socketInstance = null;

/**
 * Connect (or reuse) an authenticated Socket.IO client using the stored JWT.
 */
export function connectSocket() {
  const token = localStorage.getItem('lumina_token');
  if (!token) return null;

  if (socketInstance) {
    // Reconnect if token changed or socket is disconnected
    if (socketInstance.auth?.token !== token) {
      socketInstance.disconnect();
      socketInstance = null;
    } else if (!socketInstance.connected) {
      socketInstance.connect();
      return socketInstance;
    } else {
      return socketInstance;
    }
  }

  socketInstance = io(API_ORIGIN, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10
  });

  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
