import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth, db } from '../config/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { getAuthErrorMessage } from '../utils/authErrors';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userProfile, setUserProfile] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) {
            setUserProfile(userDoc.data());
          }
        } catch (err) {
          console.error('Error fetching user profile:', err);
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const login = async (email, password) => {
    try {
      setError(null);
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      console.error('Login error:', err);
      const message = getAuthErrorMessage(err, 'Failed to login. Please check your credentials.');
      setError(message);
      throw err;
    }
  };

  const register = async (email, password, name = '') => {
    try {
      setError(null);
      const cleanEmail = email.trim();
      const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        email: cleanEmail,
        fullName: name,
        createdAt: new Date(),
        updatedAt: new Date(),
        phone: '',
        gender: '',
        age: '',
        address: '',
        emergencyContact: '',
        preferredPickupLocations: '',
        preferredDropLocations: '',
      });
      return userCredential;
    } catch (err) {
      console.error('Registration error:', err);
      const message = getAuthErrorMessage(err, 'Failed to create account.');
      setError(message);
      throw err;
    }
  };

  const resetPassword = async (email) => {
    try {
      setError(null);
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      console.error('Password reset error:', err);
      const message = getAuthErrorMessage(err, 'Failed to send password reset email.');
      setError(message);
      throw err;
    }
  };

  const logout = async () => {
    try {
      setError(null);
      await signOut(auth);
    } catch (err) {
      console.error('Logout error:', err);
      setError(err.message || 'Failed to logout');
      throw err;
    }
  };

  const updateProfile = async (profileData) => {
    try {
      setError(null);
      if (!currentUser) throw new Error('No user logged in');

      const userDocRef = doc(db, 'users', currentUser.uid);
      await setDoc(
        userDocRef,
        {
          ...profileData,
          updatedAt: new Date(),
        },
        { merge: true }
      );

      setUserProfile((prev) => ({
        ...prev,
        ...profileData,
      }));
    } catch (err) {
      console.error('Profile update error:', err);
      setError(err.message || 'Failed to update profile');
      throw err;
    }
  };

  const value = {
    currentUser,
    userProfile,
    loading,
    error,
    login,
    register,
    resetPassword,
    logout,
    updateProfile,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
