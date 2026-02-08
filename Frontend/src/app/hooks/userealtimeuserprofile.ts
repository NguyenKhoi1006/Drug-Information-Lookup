import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { io, Socket } from 'socket.io-client';
import { UserProfile } from './Useuserprofile';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

export function useRealtimeUserProfile() {
  const { currentUser } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    if (!currentUser) {
      setLoading(false);
      return;
    }

    // Kết nối Socket.io
    const newSocket = io(API_BASE_URL, {
      transports: ['websocket', 'polling']
    });

    setSocket(newSocket);

    // Subscribe to user profile updates
    newSocket.emit('subscribe:user:profile', currentUser.uid);

    // Listen for profile updates
    newSocket.on('user:profile:update', (data) => {
      if (data.success) {
        setProfile(data.data);
        setError(null);
        setLoading(false);
      }
    });

    // Listen for errors
    newSocket.on('user:profile:error', (data) => {
      setError(data.error);
      setLoading(false);
    });

    // Cleanup on unmount
    return () => {
      newSocket.emit('unsubscribe:user:profile', currentUser.uid);
      newSocket.close();
    };
  }, [currentUser]);

  return {
    profile,
    loading,
    error,
    socket
  };
}