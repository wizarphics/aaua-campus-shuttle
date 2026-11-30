import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  PhoneAuthProvider,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { get, onValue, ref, set } from 'firebase/database';
import { PhoneAuthError, PhoneAuthVerifier } from '../components/PhoneAuthVerifier';
import { auth, database, firebaseConfig } from '../lib/firebase';
import type { DriverProfile } from '../lib/types/driver';
import { isBypassOtp } from '../lib/validators/auth';

interface DriverAuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: DriverProfile | null;
  initializing: boolean;
  requestOtp: (phone: string, fullName: string) => Promise<void>;
  confirmOtp: (code: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfileLocally: (updates: Partial<DriverProfile>) => void;
}

const DriverAuthContext = createContext<DriverAuthContextValue | undefined>(undefined);

export function DriverAuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [verificationPhone, setVerificationPhone] = useState<string | null>(null);

  // Transient OTP state lives in refs so a re-render mid-flow can't clear it.
  const pendingRequestRef = useRef<{
    resolve: () => void;
    reject: (error: Error) => void;
  } | null>(null);
  const pendingNameRef = useRef<string>('');
  const pendingPhoneRef = useRef<string>('');
  const verificationIdRef = useRef<string | null>(null);

  const hasFirebaseConfig = Object.values(firebaseConfig).every(
    (value) => typeof value === 'string' && value.length > 0,
  );

  useEffect(() => {
    let profileUnsubscribe: (() => void) | null = null;

    const authUnsubscribe = onAuthStateChanged(auth, (user) => {
      if (profileUnsubscribe) {
        profileUnsubscribe();
        profileUnsubscribe = null;
      }

      if (!user) {
        setFirebaseUser(null);
        setProfile(null);
        setInitializing(false);
        return;
      }

      setFirebaseUser(user);

      // Real-time listener: immediately syncs local profile with any changes
      // to users/drivers/{uid} (e.g. online status, route assignment, approvals)
      const driverRef = ref(database, `users/drivers/${user.uid}`);
      profileUnsubscribe = onValue(
        driverRef,
        (snapshot) => {
          if (snapshot.exists()) {
            setProfile(snapshot.val() as DriverProfile);
          } else {
            setProfile(null);
          }
          setInitializing(false);
        },
        (error) => {
          console.error('Driver profile listener error:', error);
          setInitializing(false);
        }
      );
    });

    return () => {
      if (profileUnsubscribe) {
        profileUnsubscribe();
      }
      authUnsubscribe();
    };
  }, []);

  const updateProfileLocally = (updates: Partial<DriverProfile>) => {
    setProfile((prev) => (prev ? { ...prev, ...updates } : null));
  };

  const requestOtp = async (phone: string, fullName: string) => {
    if (!hasFirebaseConfig) {
      throw new PhoneAuthError(
        'Firebase configuration is missing. Check your .env file and restart Expo.',
        'app/missing-config',
      );
    }

    pendingPhoneRef.current = phone.trim();

    // Resend on the verify screen passes an empty name; keep the original.
    if (fullName.trim()) {
      pendingNameRef.current = fullName.trim();
    }
    verificationIdRef.current = null;

    if (pendingRequestRef.current) {
      pendingRequestRef.current.reject(
        new PhoneAuthError('A verification request is already in progress.'),
      );
    }

    return new Promise<void>((resolve, reject) => {
      pendingRequestRef.current = { resolve, reject };
      setVerificationPhone(phone.trim());
    });
  };

  const handleVerified = (verificationId: string) => {
    verificationIdRef.current = verificationId;
    const pending = pendingRequestRef.current;
    pendingRequestRef.current = null;
    setVerificationPhone(null);
    pending?.resolve();
  };

  const handleVerificationError = (error: PhoneAuthError) => {
    const pending = pendingRequestRef.current;
    pendingRequestRef.current = null;
    setVerificationPhone(null);
    pending?.reject(error);
  };

  const confirmOtp = async (code: string) => {
    const trimmedCode = code.trim();

    // Bypass OTP handler (allows testing with any Nigerian number without Firebase SMS registration)
    if (isBypassOtp(trimmedCode)) {
      const digits = (pendingPhoneRef.current || '2348000000000').replace(/[^0-9]/g, '');
      const bypassEmail = `driver_${digits}@aaua-shuttle.internal`;
      const bypassPass = `AAUADriver#${digits}!2026`;

      let user: FirebaseUser;
      try {
        const cred = await signInWithEmailAndPassword(auth, bypassEmail, bypassPass);
        user = cred.user;
      } catch (err: any) {
        if (
          err.code === 'auth/user-not-found' ||
          err.code === 'auth/invalid-credential' ||
          err.code === 'auth/invalid-email'
        ) {
          const cred = await createUserWithEmailAndPassword(auth, bypassEmail, bypassPass);
          user = cred.user;
        } else {
          throw err;
        }
      }

      const uid = user.uid;
      const existing = await get(ref(database, `users/drivers/${uid}`));

      if (!existing.exists()) {
        const newProfile: DriverProfile = {
          uid,
          phone: pendingPhoneRef.current || '+2348000000000',
          fullName: pendingNameRef.current || 'AAUA Driver',
          approvalStatus: 'pending',
          assignedShuttleId: null,
          status: 'offline',
          createdAt: Date.now(),
        };
        await set(ref(database, `users/drivers/${uid}`), newProfile);
        setProfile(newProfile);
      } else {
        setProfile(existing.val() as DriverProfile);
      }

      setFirebaseUser(user);
      verificationIdRef.current = null;
      pendingNameRef.current = '';
      return;
    }

    const verificationId = verificationIdRef.current;
    if (!verificationId) {
      throw new PhoneAuthError('Request a verification code first.');
    }

    // The WebView obtains the verificationId (and solves reCAPTCHA); the
    // Firebase JS SDK completes sign-in natively from the OTP + credential.
    const credential = PhoneAuthProvider.credential(verificationId, trimmedCode);
    const result = await signInWithCredential(auth, credential);
    const uid = result.user.uid;

    const existing = await get(ref(database, `users/drivers/${uid}`));

    if (!existing.exists()) {
      // First-time verification: create a pending driver record. It cannot
      // go online or write shuttle data until an admin approves it — see
      // Addendum 1, Section 2 and the Security Rules in database.rules.json.
      const newProfile: DriverProfile = {
        uid,
        phone: result.user.phoneNumber ?? '',
        fullName: pendingNameRef.current,
        approvalStatus: 'pending',
        assignedShuttleId: null,
        status: 'offline',
        createdAt: Date.now(),
      };
      await set(ref(database, `users/drivers/${uid}`), newProfile);
      setProfile(newProfile);
    } else {
      setProfile(existing.val() as DriverProfile);
    }

    setFirebaseUser(result.user);
    verificationIdRef.current = null;
    pendingNameRef.current = '';
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <DriverAuthContext.Provider
      value={{
        firebaseUser,
        profile,
        initializing,
        requestOtp,
        confirmOtp,
        logout,
        updateProfileLocally,
      }}
    >
      {children}
      <PhoneAuthVerifier
        visible={verificationPhone !== null}
        phone={verificationPhone ?? ''}
        onVerified={handleVerified}
        onError={handleVerificationError}
        onCancel={() =>
          handleVerificationError(new PhoneAuthError('Verification cancelled.', 'app/cancelled'))
        }
      />
    </DriverAuthContext.Provider>
  );
}

export function useDriverAuth(): DriverAuthContextValue {
  const context = useContext(DriverAuthContext);
  if (!context) {
    throw new Error('useDriverAuth must be used within a DriverAuthProvider');
  }
  return context;
}
