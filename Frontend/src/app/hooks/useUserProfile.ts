import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://pkmedlab.nguyendinhkhoi.id.vn/api';

const API_ENDPOINTS = {
  USER_PROFILE: (userId: string) => `/users/${userId}/profile`,
  USER_MEDICATIONS: (userId: string) => `/users/${userId}/medications`,
  USER_MEDICATION: (userId: string, drugId: string) => `/users/${userId}/medications/${drugId}`,
  USER_HEALTH_CONDITIONS: (userId: string) => `/users/${userId}/health-conditions`,
  USER_HEALTH_CONDITION: (userId: string, condition: string) => `/users/${userId}/health-conditions/${encodeURIComponent(condition)}`,
  USER_ALLERGIES: (userId: string) => `/users/${userId}/allergies`,
  USER_ALLERGY: (userId: string, allergy: string) => `/users/${userId}/allergies/${encodeURIComponent(allergy)}`,
  USER_NOTIFICATIONS: (userId: string) => `/users/${userId}/notifications`,
  ANALYZE_DRUG: (userId: string, drugId: string) => `/users/${userId}/analyze-drug/${drugId}`,
};

function buildApiUrl(endpoint: string): string {
  return `${API_BASE_URL}${endpoint}`;
}

// ✅ Type cho lịch sử thuốc (append-only, không bao giờ xóa)
export interface MedicationHistoryEntry {
  drugId: string;
  name: string;
  time: string;
  dateAdded: string;
  dateRemoved?: string;
  status: 'active' | 'stopped';
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  location: string;
  bio: string;
  dateOfBirth: string;
  gender: string;
  bloodType: string;
  height: string;
  weight: string;
  healthConditions: string[];
  currentMedications: Array<{
    drugId: string;
    name: string;
    frequency?: string;
    startDate?: string;
    notes?: string;
    time: string;
    dateAdded: string;
  }>;
  // ✅ THÊM: Lịch sử thuốc - chỉ append, không xóa
  medicationHistory: MedicationHistoryEntry[];
  allergies: string[];
  notifications: {
    medicationReminders: boolean;
    drugInteractionAlerts: boolean;
    healthTips: boolean;
    newsletter: boolean;
  };
  createdAt?: string;
  updatedAt?: string;
}

export function useUserProfile() {
  const { currentUser } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getAuthToken = async () => {
    if (!currentUser) return null;
    return await currentUser.getIdToken();
  };

  const fetchProfile = async () => {
    if (!currentUser) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const token = await getAuthToken();
      
      const response = await fetch(buildApiUrl(API_ENDPOINTS.USER_PROFILE(currentUser.uid)), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.success) {
        setProfile(data.data);
        setError(null);
      } else {
        setError(data.message);
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [currentUser]);

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(buildApiUrl(API_ENDPOINTS.USER_PROFILE(currentUser.uid)), {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updates)
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile();
      }

      return data;
    } catch (err: any) {
      console.error('Error updating profile:', err);
      return { success: false, message: err.message };
    }
  };

  const addMedication = async (medication: { 
    drugId: string; 
    name: string; 
    frequency?: string;
    startDate?: string;
    time: string;
    notes?: string;
  }) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(buildApiUrl(API_ENDPOINTS.USER_MEDICATIONS(currentUser.uid)), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(medication)
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile();
      }

      return data;
    } catch (err: any) {
      console.error('Error adding medication:', err);
      return { success: false, message: err.message };
    }
  };

  const removeMedication = async (drugId: string) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(buildApiUrl(API_ENDPOINTS.USER_MEDICATION(currentUser.uid, drugId)), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile();
      }

      return data;
    } catch (err: any) {
      console.error('Error removing medication:', err);
      return { success: false, message: err.message };
    }
  };

  const addHealthCondition = async (condition: string) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(buildApiUrl(API_ENDPOINTS.USER_HEALTH_CONDITIONS(currentUser.uid)), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ condition })
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile();
      }

      return data;
    } catch (err: any) {
      console.error('Error adding health condition:', err);
      return { success: false, message: err.message };
    }
  };

  const removeHealthCondition = async (condition: string) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(buildApiUrl(API_ENDPOINTS.USER_HEALTH_CONDITION(currentUser.uid, condition)), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile();
      }

      return data;
    } catch (err: any) {
      console.error('Error removing health condition:', err);
      return { success: false, message: err.message };
    }
  };

  const addAllergy = async (allergy: string) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(buildApiUrl(API_ENDPOINTS.USER_ALLERGIES(currentUser.uid)), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ allergy })
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile();
      }

      return data;
    } catch (err: any) {
      console.error('Error adding allergy:', err);
      return { success: false, message: err.message };
    }
  };

  const removeAllergy = async (allergy: string) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(buildApiUrl(API_ENDPOINTS.USER_ALLERGY(currentUser.uid, allergy)), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile();
      }

      return data;
    } catch (err: any) {
      console.error('Error removing allergy:', err);
      return { success: false, message: err.message };
    }
  };

  const updateNotifications = async (notifications: UserProfile['notifications']) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(buildApiUrl(API_ENDPOINTS.USER_NOTIFICATIONS(currentUser.uid)), {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(notifications)
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile();
      }

      return data;
    } catch (err: any) {
      console.error('Error updating notifications:', err);
      return { success: false, message: err.message };
    }
  };

  const analyzeDrug = async (drugId: string) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(buildApiUrl(API_ENDPOINTS.ANALYZE_DRUG(currentUser.uid, drugId)), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      return data;
    } catch (err: any) {
      console.error('Error analyzing drug:', err);
      return { success: false, message: err.message };
    }
  };

  return {
    profile,
    loading,
    error,
    refetch: fetchProfile,
    updateProfile,
    addMedication,
    removeMedication,
    addHealthCondition,
    removeHealthCondition,
    addAllergy,
    removeAllergy,
    updateNotifications,
    analyzeDrug
  };
}