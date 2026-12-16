import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { Menu, Ticket, X } from 'lucide-react';

export default function Navbar() {
  const { pathname } = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { to: '/events', label: '/events' },
    { to: '/organizers', label: '/organizers' },
   // { to: '/admin', label: '/admin' }
  ];

  return (
    <nav className="fixed top-0 w-full z-50 border-b border-white/5 bg-[#050505]/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between relative">
        <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity z-10">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/20 hover:scale-105 transition-transform">
            <Ticket className="w-5 h-5 text-black" />
          </div>
          <span className="font-[family-name:var(--font-space)] font-bold text-xl tracking-tight text-white">
            Tikiti<span className="text-emerald-400">Hub</span>
          </span>
        </Link>

        <div className="absolute left-1/2 -translate-x-1/2 hidden md:flex items-center gap-8 text-sm font-mono">
          {navLinks.map((link) => {
            const isActive = pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`transition-colors ${
                  isActive ? 'text-emerald-400' : 'text-white/60 hover:text-emerald-400'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="w-28 hidden md:block" aria-hidden="true" />
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-white/10 bg-[#050505] px-4 pt-2 pb-4 space-y-2">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2 rounded-md text-base font-mono ${
                pathname === link.to ? 'text-emerald-400 bg-white/5' : 'text-white/80 hover:text-white hover:bg-white/5'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}

      {/* Mobile Toggle */}
      <div className="flex md:hidden absolute right-6 top-1/2 -translate-y-1/2">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>
    </nav>
  );
}
