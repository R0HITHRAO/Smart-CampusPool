import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  sendEmailVerification,
} from 'firebase/auth';
import { auth, db } from '../config/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { getAuthErrorMessage } from '../utils/authErrors';
import { isCollegeEmail } from '../utils/collegeEmail';

const AuthContext = createContext(null);

const createPolicyError = (code) => {
  const error = new Error(code);
  error.code = code;
  return error;
};

const initialUserProfile = (email) => ({
  email,
  fullName: '',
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
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && (!isCollegeEmail(user.email) || !user.emailVerified)) {
        setCurrentUser(null);
        setUserProfile(null);
        setLoading(false);
        return;
      }

      setCurrentUser(user);
      setLoading(false);

      if (!user) {
        setUserProfile(null);
        return;
      }

      const userDocRef = doc(db, 'users', user.uid);
      getDoc(userDocRef)
        .then((userDoc) => {
          if (active && auth.currentUser?.uid === user.uid && userDoc.exists()) {
            setUserProfile(userDoc.data());
          }
        })
        .catch((err) => {
          console.error('Error fetching user profile:', err);
        });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const login = async (email, password) => {
    try {
      setError(null);
      const cleanEmail = email.trim().toLowerCase();
      if (!isCollegeEmail(cleanEmail)) {
        throw createPolicyError('app/college-email-required');
      }

      const { user } = await signInWithEmailAndPassword(auth, cleanEmail, password);
      if (!user.emailVerified) {
        await user.reload().catch(() => {});
      }
      if (!user.emailVerified) {
        let resendRateLimited = false;
        try {
          await sendEmailVerification(user);
        } catch (verifyErr) {
          console.warn('Could not resend verification email on login:', verifyErr);
          if (verifyErr?.code === 'auth/too-many-requests') {
            resendRateLimited = true;
          }
        } finally {
          await signOut(auth);
        }
        throw createPolicyError(
          resendRateLimited ? 'auth/too-many-requests' : 'app/email-not-verified'
        );
      }

      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        setUserProfile(userDoc.data());
      } else {
        const profile = initialUserProfile(cleanEmail);
        await setDoc(userDocRef, profile);
        setUserProfile(profile);
      }
    } catch (err) {
      console.error('Login error:', err);
      const message = getAuthErrorMessage(err, 'Failed to login. Please check your credentials.');
      setError(message);
      throw err;
    }
  };

  const register = async (email, password) => {
    let createdUser = null;
    try {
      setError(null);
      const cleanEmail = email.trim().toLowerCase();
      if (!isCollegeEmail(cleanEmail)) {
        throw createPolicyError('app/college-email-required');
      }

      const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      createdUser = userCredential.user;
      let verificationSent = true;
      try {
        await sendEmailVerification(createdUser);
      } catch (verifyErr) {
        console.warn('Account created, but initial verification email failed:', verifyErr);
        verificationSent = false;
      } finally {
        await signOut(auth);
      }
      return { userCredential, verificationSent };
    } catch (err) {
      if (createdUser && auth.currentUser?.uid === createdUser.uid) {
        await signOut(auth);
      }
      console.error('Registration error:', err);
      const message = getAuthErrorMessage(err, 'Failed to create account.');
      setError(message);
      throw err;
    }
  };

  const resendVerificationEmail = async (email, password) => {
    try {
      setError(null);
      const cleanEmail = email.trim().toLowerCase();
      if (!isCollegeEmail(cleanEmail)) {
        throw createPolicyError('app/college-email-required');
      }
      const { user } = await signInWithEmailAndPassword(auth, cleanEmail, password);
      try {
        await user.reload().catch(() => {});
        if (user.emailVerified) {
          return { alreadyVerified: true };
        }
        await sendEmailVerification(user);
        return { alreadyVerified: false };
      } finally {
        await signOut(auth);
      }
    } catch (err) {
      console.error('Resend verification email error:', err);
      const message = getAuthErrorMessage(err, 'Could not resend verification email. Please wait a moment and try again.');
      setError(message);
      throw err;
    }
  };

  const resetPassword = async (email) => {
    try {
      setError(null);
      const cleanEmail = email.trim().toLowerCase();
      if (!isCollegeEmail(cleanEmail)) {
        throw createPolicyError('app/college-email-required');
      }
      await sendPasswordResetEmail(auth, cleanEmail);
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
    resendVerificationEmail,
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
