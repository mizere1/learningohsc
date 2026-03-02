
import React, { createContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, getDocs } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import type { UserData, ExamAttempt, UnitProgress } from '../types';
import { ADMIN_EMAIL } from '../constants';

interface AuthContextType {
  user: User | null;
  userData: UserData | null;
  loading: boolean;
  refetchUserData: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  userData: null,
  loading: true,
  refetchUserData: async () => {},
});

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAndSetUserData = useCallback(async (firebaseUser: User) => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    const docSnap = await getDoc(userRef);

    let currentUserData: UserData;

    if (docSnap.exists()) {
      currentUserData = docSnap.data() as UserData;

      // AUTOMATIC BLOCKING LOGIC:
      // Only block if balance is EXACTLY 90,000.
      if (currentUserData.role !== 'admin' && currentUserData.feeBalance === 90000) {
        await signOut(auth);
        setUser(null);
        setUserData(null);
        return;
      }
    } else {
      currentUserData = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        role: firebaseUser.email === ADMIN_EMAIL ? 'admin' : 'learner',
        approved: firebaseUser.email === ADMIN_EMAIL,
        feeBalance: 500, // Default balance
      };
      await setDoc(userRef, currentUserData);
    }

    // Fetch exams
    const examsRef = collection(db, 'users', firebaseUser.uid, 'exams');
    const examsSnapshot = await getDocs(examsRef);
    const examsData: { [key: string]: ExamAttempt } = {};
    examsSnapshot.forEach(doc => {
        examsData[doc.id] = doc.data() as ExamAttempt;
    });
    currentUserData.exams = examsData;

    // Fetch unit progress
    const unitsRef = collection(db, 'users', firebaseUser.uid, 'units');
    const unitsSnapshot = await getDocs(unitsRef);
    const unitsData: { [key: string]: UnitProgress } = {};
    unitsSnapshot.forEach(doc => {
        unitsData[doc.id] = doc.data() as UnitProgress;
    });
    currentUserData.unitProgress = unitsData;

    setUserData(currentUserData);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      if (firebaseUser) {
        setUser(firebaseUser);
        await fetchAndSetUserData(firebaseUser);
      } else {
        setUser(null);
        setUserData(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [fetchAndSetUserData]);

  const refetchUserData = useCallback(async () => {
    if (user) {
        await fetchAndSetUserData(user);
    }
  }, [user, fetchAndSetUserData]);

  return (
    <AuthContext.Provider value={{ user, userData, loading, refetchUserData }}>
      {children}
    </AuthContext.Provider>
  );
};
