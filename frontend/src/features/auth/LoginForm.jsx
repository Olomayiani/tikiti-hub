import { useState } from 'react';
import PropTypes from 'prop-types';
import { Eye, EyeOff } from 'lucide-react';
import { requestPasswordReset } from '@/services/api';

export default function LoginForm({ onLogin, onCreateAccount, onForgotPassword }) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('signin'); // 'signin' or 'signup'
  const [notice, setNotice] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false); // New state for confirm password
  const [forgotMode, setForgotMode] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    if (activeTab === 'signin') {
      // Sign In flow
      const email = e.target.email.value;
      const password = e.target.password?.value;
      const tenantName = e.target.tenantName.value;
      if (forgotMode) {
        requestPasswordReset({ email, tenantName })
          .then((response) => setNotice(response.message || response.data?.message || 'If an active account matches those details, a reset link has been sent.'))
          .catch((requestError) => setError(requestError.message))
          .finally(() => setLoading(false));
      } else {
        onLogin(email, password, tenantName)
          .catch((requestError) => setError(requestError.message))
          .finally(() => setLoading(false));
      }
    } else {
      // Create Account flow
      const fullName = e.target.fullName.value;
      const email = e.target.email.value;
      const orgName = e.target.orgName.value;
      const password = e.target.password.value;
      const confirmPassword = e.target.confirmPassword.value;

      // Password match validation
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please try again.');
        setLoading(false);
        return;
      }
      
      onCreateAccount(fullName, email, orgName, password)
        .catch((requestError) => setError(requestError.message))
        .finally(() => setLoading(false));
    }
  };

  return (
    <div className="max-w-md mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-3 mb-2">
          <h1 className="text-3xl font-bold font-[family-name:var(--font-space)]">
            Organizer Portal
          </h1>
        </div>
        <p className="text-white/60 font-mono text-sm">
          {activeTab === 'signin' 
            ? 'Sign in to access your organizer dashboard' 
            : 'Create an account to start managing your events'}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex rounded-xl bg-white/5 p-1 mb-8">
        <button
          onClick={() => { setActiveTab('signin'); setError(''); }}
          className={`flex-1 py-3 px-4 rounded-lg font-mono text-sm font-medium transition-all ${
            activeTab === 'signin'
              ? 'bg-emerald-500 text-black shadow-lg'
              : 'text-white/60 hover:text-white'
          }`}
        >
          Sign In
        </button>
        <button
          onClick={() => { setActiveTab('signup'); setError(''); }}
          className={`flex-1 py-3 px-4 rounded-lg font-mono text-sm font-medium transition-all ${
            activeTab === 'signup'
              ? 'bg-emerald-500 text-black shadow-lg'
              : 'text-white/60 hover:text-white'
          }`}
        >
          Create Account
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {activeTab === 'signin' ? (
          /* Sign In Form */
          <>
            <div>
              <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">
                COMPANY NAME
              </label>
              <input
                name="tenantName"
                type="text"
                required
                placeholder="e.g. Nairobi Sounds Collective"
                autoComplete="organization"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 outline-none input-glow transition placeholder-white/30 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">
                EMAIL ADDRESS
              </label>
              <input
                name="email"
                type="email"
                required
                placeholder="youremail@gmail.com"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 outline-none input-glow transition placeholder-white/30 font-mono text-sm"
              />
            </div>

            {!forgotMode && (
              <div>
                <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">
                  PASSWORD
                </label>
                <div className="relative">
                  <input
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 pr-12 outline-none input-glow transition placeholder-white/30 font-mono text-sm"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80 transition"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-sm font-mono pt-1">
              <label className="flex items-center gap-2 text-white/60 cursor-pointer hover:text-white/80 transition-colors">
                <input type="checkbox" className="accent-emerald-500 rounded" /> 
                <span>Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  if (onForgotPassword) {
                    onForgotPassword();
                  } else {
                    setForgotMode((value) => !value);
                    setNotice(forgotMode ? '' : 'Enter your company name and email to receive a reset link.');
                  }
                }}
                className="text-emerald-400 hover:text-emerald-300 transition-colors focus:outline-none"
              >
                {forgotMode ? 'Back to sign in' : 'Forgot password?'}
              </button>
            </div>

            {notice && <p role="status" className="text-sm text-amber-300 font-mono">{notice}</p>}
            {error && <p role="alert" className="text-sm text-red-400 font-mono">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="btn-glow w-full bg-emerald-500 hover:bg-emerald-400 text-black py-4 rounded-xl font-[family-name:var(--font-space)] font-bold transition-all shadow-lg shadow-emerald-500/30 disabled:opacity-50"
            >
              {loading ? 'Please wait...' : forgotMode ? 'Send reset link' : 'Access Dashboard'}
            </button>
          </>
        ) : (
          /* Create Account Form */
          <>
            <div>
              <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">
                FULL NAME
              </label>
              <input
                name="fullName"
                type="text"
                required
                placeholder="Jane Doe"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 outline-none input-glow transition placeholder-white/30 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">
                EMAIL
              </label>
              <input
                name="email"
                type="email"
                required
                placeholder="youremail@gmail.com"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 outline-none input-glow transition placeholder-white/30 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">
                COMPANY NAME
              </label>
              <input
                name="orgName"
                type="text"
                required
                placeholder="e.g. Nairobi Sounds Collective"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 outline-none input-glow transition placeholder-white/30 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">
                PASSWORD
              </label>
              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 pr-12 outline-none input-glow transition placeholder-white/30 font-mono text-sm"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80 transition"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* New Confirm Password Field */}
            <div>
              <label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">
                CONFIRM PASSWORD
              </label>
              <div className="relative">
                <input
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 pr-12 outline-none input-glow transition placeholder-white/30 font-mono text-sm"
                />
                <button
                  type="button"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowConfirmPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80 transition"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2 pt-1">
              <input 
                type="checkbox" 
                required 
                className="accent-emerald-500 rounded mt-1" 
              />
              <span className="text-xs font-mono text-white/60 leading-relaxed">
                I agree to the Terms of Service and Privacy Policy.
              </span>
            </div>

            {error && <p role="alert" className="text-sm text-red-400 font-mono">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="btn-glow w-full bg-emerald-500 hover:bg-emerald-400 text-black py-4 rounded-xl font-[family-name:var(--font-space)] font-bold transition-all shadow-lg shadow-emerald-500/30 disabled:opacity-50"
            >
              {loading ? 'Creating Account...' : 'Create Account & Enter Portal'}
            </button>
          </>
        )}
      </form>
    </div>
  );
}

LoginForm.propTypes = {
  onLogin: PropTypes.func.isRequired,
  onCreateAccount: PropTypes.func.isRequired,
  onForgotPassword: PropTypes.func,
};
