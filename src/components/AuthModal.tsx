import React, { useState } from 'react';
import { 
  X, 
  Sparkles, 
  ShieldCheck, 
  Lock, 
  UserCheck, 
  LogOut, 
  CloudCheck,
  AlertCircle,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { signInWithGoogle, signInAsGuest, logOut } from '../services/firebase';
import { UserProfile } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  isFirebaseAuthenticated: boolean;
  isAnonymous: boolean;
  onAuthSuccess: (user: UserProfile) => void;
  entriesCount: number;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  user,
  isFirebaseAuthenticated,
  isAnonymous,
  onAuthSuccess,
  entriesCount,
}) => {
  const [isLoading, setIsLoading] = useState<'google' | 'guest' | 'logout' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setIsLoading('google');
    setError(null);
    try {
      const fbUser = await signInWithGoogle();
      setSuccessMessage(`Signed in successfully as ${fbUser.displayName || fbUser.email}!`);
      setTimeout(() => {
        onClose();
        setSuccessMessage(null);
      }, 1200);
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        setError('Sign-in popup was closed before completing.');
      } else if (err.code === 'auth/cancelled-popup-request') {
        // Ignored
      } else {
        setError(err.message || 'Failed to sign in with Google.');
      }
    } finally {
      setIsLoading(null);
    }
  };

  const handleGuestSignIn = async () => {
    setIsLoading('guest');
    setError(null);
    try {
      const fbUser = await signInAsGuest();
      setSuccessMessage('Signed in as Guest with local cloud partition.');
      setTimeout(() => {
        onClose();
        setSuccessMessage(null);
      }, 1000);
    } catch (err: any) {
      setError(err.message || 'Failed to initialize guest session.');
    } finally {
      setIsLoading(null);
    }
  };

  const handleSignOut = async () => {
    setIsLoading('logout');
    setError(null);
    try {
      await logOut();
      setSuccessMessage('Signed out successfully.');
      setTimeout(() => {
        onClose();
        setSuccessMessage(null);
      }, 1000);
    } catch (err: any) {
      setError(err.message || 'Failed to sign out.');
    } finally {
      setIsLoading(null);
    }
  };

  const isGoogleUser = isFirebaseAuthenticated && !isAnonymous;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-stone-200 overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-br from-teal-900 via-stone-900 to-stone-950 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-stone-400 hover:text-white p-1 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif-display font-bold text-lg">
                {isGoogleUser ? 'Account & Cloud Sync' : 'Sign in to MindfulEcho'}
              </h3>
              <p className="text-xs text-stone-300">
                {isGoogleUser ? 'Authenticated via Firebase Auth' : 'Private, Owner-Bound Journal Persistence'}
              </p>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">

          {/* Feedback Messages */}
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800 animate-fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-xs text-emerald-800 animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Current Status Card */}
          <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {user.avatarUrl ? (
                  <img 
                    src={user.avatarUrl} 
                    alt={user.displayName} 
                    className="w-10 h-10 rounded-full border border-teal-200 shadow-xs"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-teal-100 border border-teal-300 text-teal-800 flex items-center justify-center font-bold text-sm">
                    {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <div>
                  <div className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
                    <span>{user.displayName || 'Mindful Journaler'}</span>
                    {isGoogleUser && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-teal-100 text-teal-800">
                        Google
                      </span>
                    )}
                    {isAnonymous && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800">
                        Guest
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-stone-500 font-mono truncate max-w-[200px]">
                    {user.email || `UID: ${user.uid.slice(0, 14)}...`}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  <CloudCheck className="w-3 h-3 text-emerald-600" />
                  Firestore
                </span>
                <p className="text-[10px] text-stone-400 mt-1">{entriesCount} entries</p>
              </div>
            </div>

            <div className="pt-2 border-t border-stone-200/80 flex items-center justify-between text-[11px] text-stone-600 font-mono">
              <span>Path: /users/{user.uid.slice(0, 8)}...</span>
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <Lock className="w-3 h-3" /> Owner-Bound
              </span>
            </div>
          </div>

          {/* Authentication Actions */}
          {!isGoogleUser ? (
            <div className="space-y-3">
              {/* Sign in with Google Button */}
              <button
                id="btn-google-sign-in"
                onClick={handleGoogleSignIn}
                disabled={isLoading !== null}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-white hover:bg-stone-50 border border-stone-300 text-stone-800 rounded-xl font-medium text-sm shadow-xs hover:shadow transition-all disabled:opacity-50"
              >
                {isLoading === 'google' ? (
                  <Loader2 className="w-5 h-5 text-stone-600 animate-spin" />
                ) : (
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.27 21.41 7.34 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.2 0 10.04 0 12s.45 3.8 1.25 5.42l4.03-3.15z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.27 2.59 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                    />
                  </svg>
                )}
                <span>Continue with Google</span>
              </button>

              {/* Guest / Anonymous Mode Button */}
              {!isAnonymous && (
                <button
                  id="btn-guest-sign-in"
                  onClick={handleGuestSignIn}
                  disabled={isLoading !== null}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-stone-100 hover:bg-stone-200/80 text-stone-700 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {isLoading === 'guest' ? (
                    <Loader2 className="w-4 h-4 text-stone-600 animate-spin" />
                  ) : (
                    <UserCheck className="w-4 h-4 text-stone-500" />
                  )}
                  <span>Continue as Guest (Instant Demo)</span>
                </button>
              )}
            </div>
          ) : (
            /* Signed In Google User Actions */
            <div className="space-y-3">
              <button
                id="btn-auth-sign-out"
                onClick={handleSignOut}
                disabled={isLoading !== null}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-stone-100 hover:bg-rose-50 hover:text-rose-700 border border-stone-200 hover:border-rose-200 text-stone-700 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {isLoading === 'logout' ? (
                  <Loader2 className="w-4 h-4 text-stone-600 animate-spin" />
                ) : (
                  <LogOut className="w-4 h-4" />
                )}
                <span>Sign Out of MindfulEcho</span>
              </button>
            </div>
          )}

          {/* Privacy & Security Explanation */}
          <div className="bg-teal-50/70 border border-teal-200/80 rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-teal-950">
              <ShieldCheck className="w-4 h-4 text-teal-700" />
              <span>Zero-Exposure Firestore Security</span>
            </div>
            <p className="text-[11px] text-teal-900 leading-relaxed">
              MindfulEcho utilizes owner-bound Firestore rules: your reflections, voice notes, and mood analytics are restricted exclusively to your authenticated user account (<span className="font-mono font-semibold">request.auth.uid == userId</span>).
            </p>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-stone-100/80 border-t border-stone-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
