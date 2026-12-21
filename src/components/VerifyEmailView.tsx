import { useState } from 'react';
import { MailCheck, RefreshCw } from 'lucide-react';
import type { AppUser } from '../types/heirloom';

interface VerifyEmailViewProps {
  user: AppUser;
  onRefreshVerification: () => Promise<boolean>;
  onResendEmail: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function VerifyEmailView({
  user,
  onRefreshVerification,
  onResendEmail,
  onSignOut,
}: VerifyEmailViewProps) {
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCheck = async () => {
    setChecking(true);
    setFeedback(null);
    try {
      const verified = await onRefreshVerification();
      if (!verified) {
        setFeedback(
          'Your email is not verified yet. Please click the confirmation link in your inbox (or spam folder) and try again.'
        );
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to check verification status.');
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setFeedback(null);
    try {
      await onResendEmail();
      setFeedback(`A fresh verification link was sent to ${user.email}.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <main className="max-w-xl mx-auto px-4 sm:px-8 py-16">
      <div className="bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg p-8 space-y-6">
        <div className="w-11 h-11 rounded-md bg-[#F2EEE7] border border-[#E4DFD5] flex items-center justify-center text-[#1E3A5F]">
          <MailCheck className="w-5 h-5" />
        </div>

        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.14em] text-[#6E685F]">
            Nonnie&apos;s Closet · Account Verification
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#1C1917]">
            Confirm your email address
          </h1>
          <p className="text-sm text-[#575148] leading-relaxed">
            We sent a verification link to{' '}
            <span className="font-medium text-[#1C1917]">{user.email}</span>. Please open that
            link to verify your account before browsing and claiming family items.
          </p>
        </div>

        {feedback && (
          <p
            role="status"
            className="text-xs text-[#575148] bg-[#F2EEE7] border border-[#E4DFD5] rounded-md px-3.5 py-2.5 leading-relaxed"
          >
            {feedback}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={handleCheck}
            disabled={checking}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Checking...' : "I've Verified My Email"}</span>
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-[#F2EEE7] hover:bg-[#E8E2D6] border border-[#D6CEBE] rounded-md transition-colors cursor-pointer"
          >
            {resending ? 'Sending...' : 'Resend Link'}
          </button>
        </div>

        <div className="pt-4 border-t border-[#E4DFD5] flex items-center justify-between text-xs text-[#6E685F]">
          <span>Signed in as {user.name || user.email}</span>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="font-medium text-[#1E3A5F] hover:underline cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    </main>
  );
}
