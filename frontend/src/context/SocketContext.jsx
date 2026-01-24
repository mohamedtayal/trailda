import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user) {
      const newSocket = io('/', {
        auth: { token: document.cookie.split('token=')[1]?.split(';')[0] },
        withCredentials: true
      });

      newSocket.on('connect', () => {
        setConnected(true);
      });

      newSocket.on('disconnect', () => {
        setConnected(false);
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
      };
    } else {
      if (socket) {
        socket.close();
        setSocket(null);
      }
    }
  }, [isAuthenticated, user?.id]);

  const joinMatch = (matchId) => {
    socket?.emit('join_match', matchId);
  };

  const leaveMatch = (matchId) => {
    socket?.emit('leave_match', matchId);
  };

  const sendTyping = (matchId) => {
    socket?.emit('typing', matchId);
  };

  const sendStopTyping = (matchId) => {
    socket?.emit('stop_typing', matchId);
  };

  return (
    <SocketContext.Provider value={{ socket, connected, joinMatch, leaveMatch, sendTyping, sendStopTyping }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within SocketProvider');
  return context;
};
