import { doc, setDoc, getDoc, collection } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { User } from 'firebase/auth';

/**
 * Firestore Structure for PK MedLab
 * 
 * users/{userId}/
 *   - Basic profile info
 *   - healthConditions: []
 *   - currentMedications: []
 *   - allergies: []
 *   - notifications: {}
 * 
 * users/{userId}/dailyCheckIns/{date}
 *   - date: string
 *   - metrics: {}
 *   - nutrition: {}
 *   - medications: []
 *   - timestamp: string
 * 
 * users/{userId}/healthHistory/{id}
 *   - type: string (symptom, diagnosis, treatment)
 *   - description: string
 *   - date: string
 *   - notes: string
 * 
 * users/{userId}/savedDrugs/{drugId}
 *   - drugId: string
 *   - name: string
 *   - savedAt: string
 *   - notes: string
 */

interface UserProfileData {
  displayName: string;
  email: string;
  photoURL?: string;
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
  }>;
  allergies: string[];
  notifications: {
    medicationReminders: boolean;
    drugInteractionAlerts: boolean;
    healthTips: boolean;
    newsletter: boolean;
  };
  createdAt: string;
  updatedAt: string;
  lastLogin: string;
}

/**
 * Initialize user profile document with default structure
 */
export async function initializeUserProfile(user: User): Promise<void> {
  const userDocRef = doc(db, 'users', user.uid);

  // Check if user already exists
  const userDoc = await getDoc(userDocRef);
  
  if (!userDoc.exists()) {
    const defaultProfile: UserProfileData = {
      displayName: user.displayName || user.email?.split('@')[0] || 'User',
      email: user.email || '',
      photoURL: user.photoURL || '',
      phone: '',
      location: '',
      bio: '',
      dateOfBirth: '',
      gender: '',
      bloodType: '',
      height: '',
      weight: '',
      healthConditions: [],
      currentMedications: [],
      allergies: [],
      notifications: {
        medicationReminders: true,
        drugInteractionAlerts: true,
        healthTips: true,
        newsletter: false,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
    };

    await setDoc(userDocRef, defaultProfile);
    console.log('✅ User profile initialized:', user.uid);

    // Initialize subcollections with placeholder documents
    await initializeSubcollections(user.uid);
  } else {
    // Update last login
    await setDoc(
      userDocRef,
      {
        lastLogin: new Date().toISOString(),
      },
      { merge: true }
    );
    console.log('✅ User login updated:', user.uid);
  }
}

/**
 * Initialize subcollections for a new user
 */
async function initializeSubcollections(userId: string): Promise<void> {
  try {
    // Create a placeholder document in dailyCheckIns (will be deleted on first real check-in)
    const initDate = new Date().toISOString().split('T')[0];
    const checkInDocRef = doc(db, 'users', userId, 'dailyCheckIns', '_init');
    await setDoc(checkInDocRef, {
      _placeholder: true,
      createdAt: new Date().toISOString(),
      note: 'This is a placeholder to initialize the collection. It will be auto-deleted.',
    });

    // Create a placeholder in healthHistory
    const historyDocRef = doc(db, 'users', userId, 'healthHistory', '_init');
    await setDoc(historyDocRef, {
      _placeholder: true,
      createdAt: new Date().toISOString(),
      note: 'This is a placeholder to initialize the collection. It will be auto-deleted.',
    });

    // Create a placeholder in savedDrugs
    const savedDrugsDocRef = doc(db, 'users', userId, 'savedDrugs', '_init');
    await setDoc(savedDrugsDocRef, {
      _placeholder: true,
      createdAt: new Date().toISOString(),
      note: 'This is a placeholder to initialize the collection. It will be auto-deleted.',
    });

    console.log('✅ Subcollections initialized for user:', userId);
  } catch (error) {
    console.error('Error initializing subcollections:', error);
  }
}

/**
 * Create daily check-in document
 */
export async function createDailyCheckIn(
  userId: string,
  checkInData: {
    metrics: {
      sleep: number;
      stress: number;
      activity: number;
      overall: number;
    };
    nutrition: {
      properMeals: boolean;
      spicyOily: boolean;
      lateNight: boolean;
    };
    medications: string[];
  }
): Promise<void> {
  const today = new Date().toISOString().split('T')[0];
  const checkInDocRef = doc(db, 'users', userId, 'dailyCheckIns', today);

  await setDoc(checkInDocRef, {
    date: today,
    ...checkInData,
    timestamp: new Date().toISOString(),
  });

  console.log('✅ Daily check-in created:', today);
}

/**
 * Check if user has checked in today
 */
export async function hasCheckedInToday(userId: string): Promise<boolean> {
  const today = new Date().toISOString().split('T')[0];
  const checkInDocRef = doc(db, 'users', userId, 'dailyCheckIns', today);
  const checkInDoc = await getDoc(checkInDocRef);

  return checkInDoc.exists();
}

/**
 * Get user's daily check-ins for a date range
 */
export async function getDailyCheckIns(
  userId: string,
  startDate: string,
  endDate: string
): Promise<any[]> {
  // This would typically use a query, but for simplicity we'll return empty array
  // In production, you'd use Firestore queries to get documents between dates
  return [];
}

/**
 * Save a drug to user's saved drugs
 */
export async function saveDrugToProfile(
  userId: string,
  drugId: string,
  drugName: string,
  notes: string = ''
): Promise<void> {
  const savedDrugDocRef = doc(db, 'users', userId, 'savedDrugs', drugId);

  await setDoc(savedDrugDocRef, {
    drugId,
    name: drugName,
    notes,
    savedAt: new Date().toISOString(),
  });

  console.log('✅ Drug saved to profile:', drugName);
}

/**
 * Add health history entry
 */
export async function addHealthHistory(
  userId: string,
  entry: {
    type: 'symptom' | 'diagnosis' | 'treatment' | 'checkup';
    description: string;
    date: string;
    notes?: string;
  }
): Promise<void> {
  const historyDocRef = doc(collection(db, 'users', userId, 'healthHistory'));

  await setDoc(historyDocRef, {
    ...entry,
    createdAt: new Date().toISOString(),
  });

  console.log('✅ Health history entry added:', entry.type);
}

/**
 * Get user profile
 */
export async function getUserProfile(userId: string): Promise<UserProfileData | null> {
  const userDocRef = doc(db, 'users', userId);
  const userDoc = await getDoc(userDocRef);

  if (userDoc.exists()) {
    return userDoc.data() as UserProfileData;
  }

  return null;
}

/**
 * Update user profile
 */
export async function updateUserProfile(
  userId: string,
  updates: Partial<UserProfileData>
): Promise<void> {
  const userDocRef = doc(db, 'users', userId);

  await setDoc(
    userDocRef,
    {
      ...updates,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  console.log('✅ User profile updated');
}

/**
 * Initialize Firestore Security Rules (for reference)
 * 
 * rules_version = '2';
 * service cloud.firestore {
 *   match /databases/{database}/documents {
 *     // Users collection
 *     match /users/{userId} {
 *       allow read, write: if request.auth != null && request.auth.uid == userId;
 *       
 *       // Subcollections
 *       match /dailyCheckIns/{checkInId} {
 *         allow read, write: if request.auth != null && request.auth.uid == userId;
 *       }
 *       
 *       match /healthHistory/{historyId} {
 *         allow read, write: if request.auth != null && request.auth.uid == userId;
 *       }
 *       
 *       match /savedDrugs/{drugId} {
 *         allow read, write: if request.auth != null && request.auth.uid == userId;
 *       }
 *     }
 *     
 *     // Drugs collection (read-only for all authenticated users)
 *     match /drugs/{drugId} {
 *       allow read: if request.auth != null;
 *       allow write: if false; // Only admins can write
 *     }
 *   }
 * }
 */