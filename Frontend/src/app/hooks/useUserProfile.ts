import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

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
    time: string;
    dateAdded: string;
  }>;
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

  // Helper để get token
  const getAuthToken = async () => {
    if (!currentUser) return null;
    return await currentUser.getIdToken();
  };

  // Load profile
  const fetchProfile = async () => {
    if (!currentUser) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const token = await getAuthToken();
      
      const response = await fetch(`${API_BASE_URL}/api/users/${currentUser.uid}/profile`, {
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

  // Update profile
  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(`${API_BASE_URL}/api/users/${currentUser.uid}/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updates)
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile(); // Reload profile
      }

      return data;
    } catch (err: any) {
      console.error('Error updating profile:', err);
      return { success: false, message: err.message };
    }
  };

  // Add medication
  const addMedication = async (medication: { drugId: string; name: string; time: string }) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(`${API_BASE_URL}/api/users/${currentUser.uid}/medications`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(medication)
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile(); // Reload profile
      }

      return data;
    } catch (err: any) {
      console.error('Error adding medication:', err);
      return { success: false, message: err.message };
    }
  };

  // Remove medication
  const removeMedication = async (index: number) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(`${API_BASE_URL}/api/users/${currentUser.uid}/medications/${index}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile(); // Reload profile
      }

      return data;
    } catch (err: any) {
      console.error('Error removing medication:', err);
      return { success: false, message: err.message };
    }
  };

  // Add health condition
  const addHealthCondition = async (condition: string) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(`${API_BASE_URL}/api/users/${currentUser.uid}/health-conditions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ condition })
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile(); // Reload profile
      }

      return data;
    } catch (err: any) {
      console.error('Error adding health condition:', err);
      return { success: false, message: err.message };
    }
  };

  // Remove health condition
  const removeHealthCondition = async (index: number) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(`${API_BASE_URL}/api/users/${currentUser.uid}/health-conditions/${index}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile(); // Reload profile
      }

      return data;
    } catch (err: any) {
      console.error('Error removing health condition:', err);
      return { success: false, message: err.message };
    }
  };

  // Add allergy
  const addAllergy = async (allergy: string) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(`${API_BASE_URL}/api/users/${currentUser.uid}/allergies`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ allergy })
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile(); // Reload profile
      }

      return data;
    } catch (err: any) {
      console.error('Error adding allergy:', err);
      return { success: false, message: err.message };
    }
  };

  // Remove allergy
  const removeAllergy = async (index: number) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(`${API_BASE_URL}/api/users/${currentUser.uid}/allergies/${index}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile(); // Reload profile
      }

      return data;
    } catch (err: any) {
      console.error('Error removing allergy:', err);
      return { success: false, message: err.message };
    }
  };

  // Update notifications
  const updateNotifications = async (notifications: UserProfile['notifications']) => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(`${API_BASE_URL}/api/users/${currentUser.uid}/notifications`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(notifications)
      });

      const data = await response.json();

      if (data.success) {
        await fetchProfile(); // Reload profile
      }

      return data;
    } catch (err: any) {
      console.error('Error updating notifications:', err);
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
    updateNotifications
  };
}