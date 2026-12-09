import React, { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Badge } from '@astryxdesign/core/Badge';
import { Switch } from '@astryxdesign/core/Switch';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Heading, Text } from '@astryxdesign/core/Text';
import {
  CheckCircle2, Wallet, BookOpen, Target, UtensilsCrossed,
  Clock, Film, Phone, Mic, Camera, Link2, Sun, Shield, Zap, WifiOff
} from 'lucide-react';
import BrandMark from '@/components/BrandMark';

const MODULES = [
  { icon: CheckCircle2, name: 'Tasks & Schedule', desc: 'Priority inbox plus drag-and-drop daily time-blocking.' },
  { icon: Wallet, name: 'Expenses & OCR', desc: 'Instant receipt review card and budget analytics.' },
  { icon: BookOpen, name: 'Notes Vault', desc: 'Structured notes with markdown and instant Ctrl+K search.' },
  { icon: Target, name: 'Atomic Habits', desc: 'Consistency streaks tied directly into daily focus.' },
  { icon: UtensilsCrossed, name: 'Meal Tracker', desc: 'Quick daily meal and calorie tracking.' },
  { icon: Clock, name: 'Focus & Alarms', desc: 'Built-in timers, alarms, and desktop alerts.' },
  { icon: Phone, name: 'Call Reminders', desc: 'Scheduled follow-ups synced with Google Contacts.' },
  { icon: Sun, name: 'Sunday Ritual', desc: 'Weekly reflection and intention setting every Sunday.' },
  { icon: Link2, name: 'Link Manager', desc: 'Automatic bookmark previews and PWA share target.' },
  { icon: Mic, name: 'Natural Voice', desc: 'Speak tasks, expenses, or notes and sort automatically.' },
  { icon: Camera, name: 'Receipt Scanner', desc: 'On-device Tesseract OCR with editable confirmation.' },
  { icon: Film, name: 'Watchlist & Bucket', desc: 'Long-term life goals and saved recommendations.' }
];

export default function FeaturesSection({ onLogin, onTryGuest }) {
  const [demoSwitch, setDemoSwitch] = useState(true);
  const [demoCheck, setDemoCheck] = useState(true);
  const [demoQuery, setDemoQuery] = useState('');

  return (
    <div className="bg-white text-[#0A1317]">
      {/* Section 1: 3-Column Bento Grid modeled after astryx.atmeta.com */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Editorial Headline + Theme Bento */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <div className="space-y-3">
              <Heading level={2} weight="bold">
                Start anywhere.
                <br />
                Organize anything.
                <br />
                Move faster.
              </Heading>
              <Text type="body" color="secondary">
                A personal operating system that adapts to your daily rhythm, powered by Astryx components for clarity, speed, and zero visual clutter.
              </Text>
            </div>

            <div className="rounded-3xl bg-[#E6F0FF] p-6 space-y-5">
              <div>
                <h3 className="text-lg font-semibold text-[#0A1317]">
                  Cohesive themes that stay crisp
                </h3>
                <p className="text-sm text-[#445564] mt-1">
                  Built on @astryxdesign/theme-neutral with pure carbon dark mode and high-contrast typography.
                </p>
              </div>
              <Card elevation="low" padding={4}>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge label="Neutral Theme" variant="blue" />
                    <span className="text-xs font-mono text-[#445564]">#225BFF</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#225BFF]" />
                    <span className="w-6 h-6 rounded-full bg-[#111112]" />
                    <span className="w-6 h-6 rounded-full bg-[#FAF6F0] border border-black/10" />
                    <span className="w-6 h-6 rounded-full bg-[#E6F0FF] border border-black/10" />
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Middle Column: Interactive Components + Agent Capture */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <div className="rounded-3xl bg-[#E6F0FF] p-6 space-y-5">
              <div>
                <h3 className="text-lg font-semibold text-[#0A1317]">
                  Native Astryx UI controls
                </h3>
                <p className="text-sm text-[#445564] mt-1">
                  Accessible inputs, segmented tabs, switches, and focus dialogs across every workflow.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge label="Focus" variant="blue" />
                  <Badge label="Active" variant="green" />
                  <CheckboxInput
                    label="Done"
                    isLabelHidden
                    value={demoCheck}
                    onChange={(val) => setDemoCheck(val)}
                    size="sm"
                  />
                  <Switch
                    label="Sync"
                    isLabelHidden
                    value={demoSwitch}
                    onChange={(val) => setDemoSwitch(val)}
                    size="sm"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button label="Secondary" variant="secondary" size="sm" onClick={onTryGuest || onLogin} />
                  <Button label="Primary" variant="primary" size="sm" onClick={onLogin} />
                </div>
                <TextInput
                  label="Quick filter"
                  isLabelHidden
                  placeholder="Try typing or press Ctrl+K inside..."
                  value={demoQuery}
                  onChange={(val) => setDemoQuery(val)}
                  size="sm"
                />
              </div>
            </div>

            <div className="rounded-3xl bg-[#E6F0FF] p-6 space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-[#0A1317]">
                  Intelligent capture routing
                </h3>
                <p className="text-sm text-[#445564] mt-1">
                  Type or speak naturally and sort items straight to Tasks, Expenses, Reminders, or Notes.
                </p>
              </div>
              <Card elevation="low" padding={3}>
                <div className="flex items-center justify-between gap-2 text-xs text-[#445564]">
                  <span>&ldquo;Pay electric bill tomorrow 10am&rdquo;</span>
                  <Badge label="Tasks" variant="blue" />
                </div>
              </Card>
            </div>
          </div>

          {/* Right Column: Modules Bento */}
          <div className="lg:col-span-4 rounded-3xl bg-[#E6F0FF] p-6 space-y-5 h-full">
            <div>
              <h3 className="text-lg font-semibold text-[#0A1317]">
                15+ integrated modules
              </h3>
              <p className="text-sm text-[#445564] mt-1">
                Everything lives cleanly inside one AppShell with customizable sidebar focus areas.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {MODULES.slice(0, 6).map((mod) => {
                const Icon = mod.icon;
                return (
                  <Card key={mod.name} elevation="low" padding={3}>
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#E6F0FF] text-[#225BFF] flex items-center justify-center shrink-0">
                        <Icon size={15} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#0A1317]">{mod.name}</div>
                        <div className="text-[11px] text-[#445564] leading-snug mt-0.5">{mod.desc}</div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Astryx Architecture Pillars (matching "Astryx powers over..." 3-column pillars) */}
      <section id="about" className="border-t border-black/[0.06] bg-[#F8FAFC] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4 space-y-3">
            <Heading level={2} weight="bold">
              Built for focus, offline resilience, and privacy
            </Heading>
            <Text type="body" color="secondary">
              Local IndexedDB speed paired with signed Cloudflare D1 edge sync and optional Google Calendar, Tasks, Contacts, and Drive connectors.
            </Text>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="space-y-2.5">
              <div className="w-8 h-8 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center">
                <Zap size={16} />
              </div>
              <h3 className="text-base font-semibold text-[#0A1317]">Designed for speed</h3>
              <p className="text-sm text-[#445564] leading-relaxed">
                Instant local writes and route-split bundles keep every screen snappy from the first tap.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="w-8 h-8 rounded-full bg-indigo-100 text-[#225BFF] flex items-center justify-center">
                <WifiOff size={16} />
              </div>
              <h3 className="text-base font-semibold text-[#0A1317]">Offline-first storage</h3>
              <p className="text-sm text-[#445564] leading-relaxed">
                Work without connectivity in Guest or signed-in mode; timestamp merging reconciles changes cleanly.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                <Shield size={16} />
              </div>
              <h3 className="text-base font-semibold text-[#0A1317]">Zero noise pricing</h3>
              <p className="text-sm text-[#445564] leading-relaxed">
                Free workspace access with all 15+ productivity modules, zero ads, and full JSON backup export.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Bottom Astryx CTA Banner & Clean Footer */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-8 py-16">
        <div className="rounded-3xl bg-[#FAF6F0] border border-black/[0.06] px-6 py-14 sm:py-16 text-center space-y-5">
          <div className="inline-flex items-center justify-center gap-2.5">
            <span className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#0A1317]">
              Discover the full
            </span>
            <BrandMark size={30} />
            <span className="text-2xl sm:text-4xl font-black tracking-[-0.04em] text-[#225BFF]">
              ASTRYX
            </span>
            <span className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#0A1317]">
              workspace
            </span>
          </div>
          <p className="text-sm sm:text-base text-[#445564] max-w-xl mx-auto">
            Try the live workspace instantly in local guest mode, or sign in to sync across desktop and mobile.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Button label="Get started" variant="primary" size="lg" onClick={onLogin} />
            {onTryGuest && (
              <Button label="Try Live Workspace" variant="secondary" size="lg" onClick={onTryGuest} />
            )}
          </div>
        </div>
      </section>

      <footer className="max-w-7xl mx-auto px-4 sm:px-8 py-8 border-t border-black/[0.07] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <BrandMark size={20} color="#445564" />
          <span className="text-sm font-bold text-[#445564] tracking-tight">Astryx</span>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs text-[#445564]">
          <a href="#features" className="hover:text-[#0A1317]">Workspace</a>
          <a href="#about" className="hover:text-[#0A1317]">Architecture</a>
          <a href="#pricing" className="hover:text-[#0A1317]">Pricing</a>
        </div>
        <div className="text-xs text-[#6E7F8D]">
          &copy; 2026 Astryx Personal OS
        </div>
      </footer>
    </div>
  );
}
