import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { BLUEPRINT_LIMITS } from '../types/heirloom';

export type AuthModalTab = 'signin' | 'signup';

interface AuthModalProps {
  isOpen: boolean;
  initialTab: AuthModalTab;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (name: string, email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
}

export function AuthModal({
  isOpen,
  initialTab = 'signin',
  onClose,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onResetPassword,
}: AuthModalProps) {
  const [tab, setTab] = useState<AuthModalTab>(initialTab);
  const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
  const [prevOpen, setPrevOpen] = useState(isOpen);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (isOpen !== prevOpen || initialTab !== prevInitialTab) {
    setPrevOpen(isOpen);
    setPrevInitialTab(initialTab);
    if (isOpen) {
      setTab(initialTab);
      setErrorMsg(null);
      setInfoMsg(null);
    }
  }

  if (!isOpen) return null;

  const handleGoogle = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await onGoogleSignIn();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (tab === 'signup' && !displayName.trim()) {
      setErrorMsg('Please enter your name so family members know who you are.');
      return;
    }
    if (!email.trim()) {
      setErrorMsg('Please enter your email address.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (tab === 'signup') {
        await onEmailSignUp(displayName.trim(), email.trim(), password);
      } else {
        await onEmailSignIn(email.trim(), password);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('Enter your email address above first, then click Forgot password.');
      return;
    }
    setSubmitting(true);
    try {
      await onResetPassword(email.trim());
      setInfoMsg(`Password reset email sent to ${email.trim()}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send password reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg max-w-md w-full overflow-hidden shadow-xl my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4DFD5]">
          <div>
            <p className="text-xs text-[#6E685F]">Nonnie&apos;s Closet</p>
            <h2 id="auth-modal-title" className="font-serif text-2xl font-semibold text-[#1C1917]">
              {tab === 'signup' ? 'Create Family Account' : 'Family Member Sign In'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-1.5 text-[#575148] hover:text-[#1C1917] hover:bg-[#F2EEE7] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Google Sign-In */}
          <button
            type="button"
            onClick={handleGoogle}
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-medium text-[#1C1917] bg-white hover:bg-[#F5F2EB] border border-[#D6CEBE] rounded-md transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="relative flex items-center">
            <div className="flex-1 border-t border-[#E4DFD5]" />
            <span className="px-3 text-xs text-[#6E685F]">or use email &amp; password</span>
            <div className="flex-1 border-t border-[#E4DFD5]" />
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 p-1 bg-[#F2EEE7] border border-[#E4DFD5] rounded-md">
            <button
              type="button"
              onClick={() => {
                setTab('signin');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                tab === 'signin'
                  ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs'
                  : 'text-[#6E685F] hover:text-[#1C1917]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                tab === 'signup'
                  ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs'
                  : 'text-[#6E685F] hover:text-[#1C1917]'
              }`}
            >
              Create Account
            </button>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="text-xs text-[#9A3412] bg-[#9A3412]/8 border border-[#9A3412]/20 rounded-md px-3 py-2.5 leading-relaxed"
            >
              {errorMsg}
            </p>
          )}

          {infoMsg && (
            <p
              role="status"
              className="text-xs text-[#14532D] bg-[#14532D]/8 border border-[#14532D]/20 rounded-md px-3 py-2.5 leading-relaxed"
            >
              {infoMsg}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'signup' && (
              <div>
                <label
                  htmlFor="auth-display-name"
                  className="block text-xs font-medium text-[#575148] mb-1"
                >
                  Full Name
                </label>
                <input
                  id="auth-display-name"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.OWNER_NAME_MAX}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g., Claire Miller"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-[#575148] mb-1">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#575148]">
                  Password
                </label>
                {tab === 'signin' && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-xs text-[#1E3A5F] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tab === 'signup' ? 'At least 8 characters' : 'Enter password'}
                  className="w-full pl-3 pr-10 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E685F] hover:text-[#1C1917] p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              {submitting
                ? tab === 'signup'
                  ? 'Creating Account...'
                  : 'Signing In...'
                : tab === 'signup'
                  ? 'Create Account'
                  : 'Sign In'}
            </button>

            {tab === 'signup' && (
              <p className="text-xs text-[#6E685F] text-center leading-relaxed">
                We&apos;ll send a quick email verification link before unlocking the family catalog.
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
