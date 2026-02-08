import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { io, Socket } from 'socket.io-client';
import { DailyCheckIn } from './usedailycheckin';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

export function useRealtimeCheckIns() {
  const { currentUser } = useAuth();
  const [checkIns, setCheckIns] = useState<DailyCheckIn[]>([]);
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

    // Subscribe to check-ins updates
    newSocket.emit('subscribe:user:checkins', currentUser.uid);

    // Listen for check-ins updates
    newSocket.on('user:checkins:update', (data) => {
      if (data.success) {
        setCheckIns(data.data);
        setError(null);
        setLoading(false);
      }
    });

    // Listen for errors
    newSocket.on('user:checkins:error', (data) => {
      setError(data.error);
      setLoading(false);
    });

    // Cleanup on unmount
    return () => {
      newSocket.emit('unsubscribe:user:checkins', currentUser.uid);
      newSocket.close();
    };
  }, [currentUser]);

  // Get today's check-in
  const getTodayCheckIn = (): DailyCheckIn | null => {
    const today = new Date().toISOString().split('T')[0];
    return checkIns.find(checkIn => checkIn.date === today) || null;
  };

  return {
    checkIns,
    todayCheckIn: getTodayCheckIn(),
    loading,
    error,
    socket
  };
}