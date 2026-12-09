import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import BrandMark from '@/components/BrandMark';

export default function LandingNavbar({ onLogin, onTryGuest }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const scrollTo = (id) => {
    setMobileOpen(false);
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navItems = [
    { id: 'home', label: 'Overview' },
    { id: 'features', label: 'Workspace' },
    { id: 'about', label: 'Architecture' },
    { id: 'pricing', label: 'Pricing' }
  ];

  return (
    <header className="w-full h-20 px-4 sm:px-8 flex items-center justify-between max-w-7xl mx-auto relative z-20">
      <button
        type="button"
        onClick={() => scrollTo('home')}
        className="flex items-center gap-2.5 text-left"
      >
        <BrandMark size={26} />
        <span className="font-bold text-[15px] tracking-tight text-[#0A1317]">
          Astryx
        </span>
      </button>

      <nav className="hidden md:flex items-center gap-7 text-[14px] font-medium text-[#445564]">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => scrollTo(item.id)}
            className="hover:text-[#0A1317] transition-colors"
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="flex items-center gap-2">
        {onTryGuest && (
          <div className="hidden sm:block">
            <Button
              label="Live Demo"
              variant="secondary"
              size="sm"
              onClick={onTryGuest}
            />
          </div>
        )}
        <Button
          label="Get started"
          variant="primary"
          size="sm"
          onClick={onLogin}
        />
        <div className="md:hidden">
          <IconButton
            label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            icon={mobileOpen ? <X size={16} /> : <Menu size={16} />}
            variant="ghost"
            size="sm"
            onClick={() => setMobileOpen((prev) => !prev)}
          />
        </div>
      </div>

      {mobileOpen && (
        <div className="absolute top-full left-4 right-4 mt-1 bg-white rounded-2xl shadow-lg border border-black/10 p-3 z-30 md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className="px-3 py-2.5 text-sm font-medium text-left text-[#0A1317] hover:bg-neutral-100 rounded-xl transition"
              >
                {item.label}
              </button>
            ))}
            {onTryGuest && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onTryGuest();
                }}
                className="px-3 py-2.5 text-sm font-medium text-left text-[#225BFF] hover:bg-blue-50 rounded-xl transition"
              >
                Try Live Workspace
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
