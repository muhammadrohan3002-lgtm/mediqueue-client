import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../lib/api';

const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

function GoogleLogoIcon({ className = 'h-5 w-5 shrink-0' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

function ConfiguredGoogleButton({ mode, redirectTo, disabled, onErrorMessage }) {
  const { loginWithGoogle, registerWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const triggerGoogleAuth = useGoogleLogin({
    scope: 'openid email profile',
    prompt: 'select_account',
    onSuccess: async (tokenResponse) => {
      const accessToken = tokenResponse?.access_token;
      if (!accessToken) {
        const msg = 'Google did not return an access token. Please try again.';
        onErrorMessage?.(msg);
        toast.error(msg);
        return;
      }

      onErrorMessage?.('');
      setGoogleSubmitting(true);
      try {
        if (mode === 'register') {
          const data = await registerWithGoogle({ accessToken });
          toast.success(data?.message || 'Registration successful! Please log in to continue.');
          navigate('/login', { replace: true });
        } else {
          await loginWithGoogle({ accessToken });
          toast.success('Signed in with Google successfully!');
          navigate(redirectTo, { replace: true });
        }
      } catch (err) {
        const msg = getErrorMessage(err, 'Google authentication failed. Please try again.');
        onErrorMessage?.(msg);
        toast.error(msg);
      } finally {
        setGoogleSubmitting(false);
      }
    },
    onError: () => {
      const msg = 'Google sign-in could not be completed. Please try again.';
      onErrorMessage?.(msg);
      toast.error(msg);
    },
    onNonOAuthError: (nonOAuthErr) => {
      if (nonOAuthErr?.type === 'popup_closed') return;
      const msg = 'Google sign-in popup was blocked or failed to open.';
      onErrorMessage?.(msg);
      toast.error(msg);
    },
  });

  return (
    <button
      type="button"
      onClick={() => triggerGoogleAuth()}
      disabled={disabled || googleSubmitting}
      className="inline-flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/90 px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-100 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/60 disabled:pointer-events-none disabled:opacity-60 transition"
    >
      {googleSubmitting ? (
        <Loader2 className="h-5 w-5 animate-spin text-brand-600 dark:text-brand-400" />
      ) : (
        <GoogleLogoIcon className="h-5 w-5 shrink-0" />
      )}
      <span>{googleSubmitting ? 'Connecting to Google...' : 'Continue with Google'}</span>
    </button>
  );
}

export function GoogleAuthButton({ mode = 'login', redirectTo = '/', disabled = false, onErrorMessage }) {
  return (
    <div className="mt-6">
      <div className="relative mb-5">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200 dark:border-slate-800" />
        </div>
        <div className="relative flex justify-center text-xs uppercase tracking-wider">
          <span className="bg-white dark:bg-slate-900 px-3 text-slate-400">Or continue with</span>
        </div>
      </div>

      {!googleClientId ? (
        <p className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-3 py-2.5 text-center text-xs text-slate-500 dark:text-slate-400">
          Google Sign-In requires <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> in <code className="font-mono">.env</code>.
        </p>
      ) : (
        <ConfiguredGoogleButton
          mode={mode}
          redirectTo={redirectTo}
          disabled={disabled}
          onErrorMessage={onErrorMessage}
        />
      )}
    </div>
  );
}
