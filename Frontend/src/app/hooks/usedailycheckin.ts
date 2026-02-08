import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

export interface DailyCheckIn {
  id: string;
  date: string;
  metrics: {
    sleep: number;
    stress: number;
    activity: number;
  };
  nutrition: {
    properMeals: boolean;
    spicyOily: boolean;
    lateNight: boolean;
  };
  medications: string[];
  timestamp: string;
}

export function useDailyCheckIn() {
  const { currentUser } = useAuth();
  const [todayCheckIn, setTodayCheckIn] = useState<DailyCheckIn | null>(null);
  const [checkInHistory, setCheckInHistory] = useState<DailyCheckIn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Helper để get token
  const getAuthToken = async () => {
    if (!currentUser) return null;
    return await currentUser.getIdToken();
  };

  // Load today's check-in
  const fetchTodayCheckIn = async () => {
    if (!currentUser) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const token = await getAuthToken();
      
      const response = await fetch(`${API_BASE_URL}/api/users/${currentUser.uid}/check-ins/today`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.success) {
        setTodayCheckIn(data.data);
        setError(null);
      } else {
        setError(data.message);
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Error fetching today check-in:', err);
    } finally {
      setLoading(false);
    }
  };

  // Load check-in history
  const fetchCheckInHistory = async (limit: number = 30) => {
    if (!currentUser) return;

    try {
      const token = await getAuthToken();
      
      const response = await fetch(`${API_BASE_URL}/api/users/${currentUser.uid}/check-ins?limit=${limit}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.success) {
        setCheckInHistory(data.data);
      }
    } catch (err: any) {
      console.error('Error fetching check-in history:', err);
    }
  };

  useEffect(() => {
    fetchTodayCheckIn();
    fetchCheckInHistory();
  }, [currentUser]);

  // Create daily check-in
  const createCheckIn = async (checkInData: {
    metrics: DailyCheckIn['metrics'];
    nutrition: DailyCheckIn['nutrition'];
    medications: string[];
  }) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      const today = new Date().toISOString().split('T')[0];
      
      const response = await fetch(`${API_BASE_URL}/api/users/${currentUser.uid}/check-ins`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          date: today,
          ...checkInData
        })
      });

      const data = await response.json();

      if (data.success) {
        await fetchTodayCheckIn(); // Reload today's check-in
        await fetchCheckInHistory(); // Reload history
      }

      return data;
    } catch (err: any) {
      console.error('Error creating check-in:', err);
      return { success: false, message: err.message };
    }
  };

  // Calculate overall score
  const calculateOverallScore = (metrics: DailyCheckIn['metrics']): number => {
    const sleepScore = metrics.sleep;
    const activityScore = metrics.activity;
    const stressScore = 100 - metrics.stress; // Đảo ngược stress
    
    return Math.round((sleepScore + activityScore + stressScore) / 3);
  };

  return {
    todayCheckIn,
    checkInHistory,
    loading,
    error,
    refetch: fetchTodayCheckIn,
    refetchHistory: fetchCheckInHistory,
    createCheckIn,
    calculateOverallScore
  };
}