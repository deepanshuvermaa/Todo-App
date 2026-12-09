import React from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { themes, defaultThemeSlug } from '@/astryx-themes';
import '@/styles/fonts.css';
import HeroSection from './components/HeroSection';
import FeaturesSection from './components/FeaturesSection';

export default function LandingPage({ onLogin, onTryGuest }) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <div className="min-h-screen w-full bg-white text-[#0A1317]">
        <HeroSection onLogin={onLogin} onTryGuest={onTryGuest} />
        <FeaturesSection onLogin={onLogin} onTryGuest={onTryGuest} />
      </div>
    </Theme>
  );
}
