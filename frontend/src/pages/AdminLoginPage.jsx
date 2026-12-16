import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { requestPasswordReset } from '@/services/api';
import { useAuth } from '@/features/auth/useAuth';

export default function AdminLoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const submit = async (event) => {
    event.preventDefault(); setError(''); setNotice(''); setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      if (forgot) {
        const response = await requestPasswordReset({ email: form.get('email'), tenantName: form.get('tenantName') });
        setNotice(response.message || response.data?.message || 'If an active account matches those details, a reset link has been sent.');
      } else {
        await login(form.get('email'), form.get('password'), form.get('tenantName'));
        const user = JSON.parse(localStorage.getItem('tikiti_user') || 'null');
        if (user?.role !== 'SUPER_ADMIN') { logout(); throw new Error('This sign-in is only for the system owner.'); }
        navigate('/admin', { replace: true });
      }
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  };
  return (
    <main className="pt-24 pb-20 min-h-screen max-w-3xl mx-auto px-6">
      <section className="glass rounded-2xl p-8 max-w-md mx-auto">
        <div className="text-center mb-8"><p className="terminal-label mb-2">SYSTEM OWNER ACCESS</p><h1 className="text-3xl font-bold font-[family-name:var(--font-space)]">Admin <span className="gradient-text">Sign In</span></h1><p className="text-white/60 font-mono text-sm mt-2">Use the dedicated owner account to monitor TikitiHub.</p></div>
        <form onSubmit={submit} className="space-y-5">
          <div><label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">NAME</label><input name="tenantName" required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 outline-none input-glow transition font-mono text-sm" /></div>
          <div><label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">EMAIL ADDRESS</label><input name="email" type="email" required placeholder="owner@company.com" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 outline-none input-glow transition placeholder-white/30 font-mono text-sm" /></div>
          {!forgot && <div><label className="block text-xs font-mono mb-2 text-white/60 tracking-wider">PASSWORD</label><div className="relative"><input name="password" type={showPassword ? 'text' : 'password'} required minLength={8} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 pr-12 outline-none input-glow transition font-mono text-sm" /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>}
          {notice && <p role="status" className="text-sm text-emerald-300 font-mono">{notice}</p>}{error && <p role="alert" className="text-sm text-red-300 font-mono">{error}</p>}
          <button type="submit" disabled={loading} className="btn-glow w-full bg-emerald-500 hover:bg-emerald-400 text-black py-4 rounded-xl font-[family-name:var(--font-space)] font-bold transition-all disabled:opacity-50">{loading ? 'Please wait…' : forgot ? 'Send reset link' : 'Access Admin Portal'}</button>
        </form>
        <div className="mt-5 flex justify-between text-xs font-mono"><button type="button" onClick={() => { setForgot((value) => !value); setError(''); setNotice(''); }} className="text-emerald-400 hover:text-emerald-300">{forgot ? 'Back to sign in' : 'Forgot password?'}</button><Link to="/organizers" className="text-white/50 hover:text-white">Organizer portal</Link></div>
      </section>
    </main>
  );
}
