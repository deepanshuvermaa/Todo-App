import React, { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Badge } from '@astryxdesign/core/Badge';
import { Switch } from '@astryxdesign/core/Switch';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { Mic, ArrowUpRight, CheckCircle2, Calendar } from 'lucide-react';
import LandingNavbar from './LandingNavbar';
import BrandMark from '@/components/BrandMark';

export default function HeroSection({ onLogin, onTryGuest }) {
  const [focusToggle, setFocusToggle] = useState(true);
  const [priorityTaskDone, setPriorityTaskDone] = useState(true);

  return (
    <section className="relative w-full overflow-hidden astryx-hero-aurora border-b border-black/[0.06]">
      <LandingNavbar onLogin={onLogin} onTryGuest={onTryGuest} />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-8 pt-10 pb-20 sm:pt-14 sm:pb-28">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-10">
          {/* Left Floating Preview Card (Astryx UI Primitives) */}
          <div className="hidden xl:block w-[270px] shrink-0">
            <Card elevation="med" padding={4}>
              <div className="space-y-3.5 text-left">
                <div className="flex items-center justify-between">
                  <Badge label="Daily Rhythm" variant="blue" />
                  <Calendar size={14} className="text-[#445564]" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#0A1317]">
                    Morning Deep Work
                  </div>
                  <Text type="supporting" color="secondary">
                    9:00 AM - 11:30 AM scheduled
                  </Text>
                </div>
                <CheckboxInput
                  label="Finalize weekly roadmap"
                  value={priorityTaskDone}
                  onChange={(checked) => setPriorityTaskDone(checked)}
                  size="sm"
                />
                <ProgressBar
                  label="Today completion"
                  value={priorityTaskDone ? 82 : 54}
                  max={100}
                  variant="accent"
                  hasValueLabel
                />
                <div className="pt-1 border-t border-black/[0.06]">
                  <Switch
                    label="Focus shield"
                    labelPosition="start"
                    labelSpacing="spread"
                    size="sm"
                    value={focusToggle}
                    onChange={(val) => setFocusToggle(val)}
                  />
                </div>
              </div>
            </Card>
          </div>

          {/* Center Hero Brand & Value Prop */}
          <div className="flex-1 flex flex-col items-center text-center max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-3 mb-5">
              <BrandMark size={46} />
              <span
                className="font-black tracking-[-0.04em] text-[#225BFF] select-none leading-none"
                style={{ fontSize: 'clamp(42px, 7vw, 68px)' }}
              >
                ASTRYX
              </span>
            </div>

            <h1
              className="text-[#0A1317] tracking-[-0.03em] font-semibold"
              style={{
                fontSize: 'clamp(28px, 4.6vw, 46px)',
                lineHeight: 1.12
              }}
            >
              A personal operating system that is unified, calm, and ready every day
            </h1>

            <p className="mt-4 text-[#445564] text-sm sm:text-base max-w-xl leading-relaxed">
              Tasks, time-blocking schedule, habits, expenses OCR, journal, and Google ecosystem sync — designed from the ground up with Astryx UI.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Button
                label="Get started"
                variant="primary"
                size="lg"
                onClick={onLogin}
              />
              {onTryGuest && (
                <Button
                  label="Try Live Workspace"
                  variant="secondary"
                  size="lg"
                  onClick={onTryGuest}
                />
              )}
            </div>

            <div className="mt-5 flex items-center gap-2 text-xs text-[#445564]">
              <CheckCircle2 size={13} className="text-[#225BFF]" />
              <span>Built on React 19+, Astryx Design System &amp; Cloudflare Edge Sync</span>
            </div>
          </div>

          {/* Right Floating Preview Card (Voice + Expenses Sort) */}
          <div className="hidden xl:block w-[270px] shrink-0">
            <Card elevation="med" padding={4}>
              <div className="space-y-3 text-left">
                <div className="flex items-center justify-between">
                  <Badge label="Auto-Sorted" variant="green" />
                  <ArrowUpRight size={14} className="text-[#445564]" />
                </div>
                <div className="rounded-xl bg-[#F1F4F7] px-3 py-2 text-xs text-[#0A1317] font-medium flex items-center gap-2">
                  <Mic size={13} className="text-[#225BFF] shrink-0" />
                  <span className="truncate">&ldquo;Spent 240 on coffee&rdquo;</span>
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-[#445564]">
                    <span>Routed module</span>
                    <span className="font-semibold text-[#0A1317]">Expenses</span>
                  </div>
                  <div className="flex items-center justify-between text-[#445564]">
                    <span>Category</span>
                    <span className="font-semibold text-[#0A1317]">Food &amp; Dining</span>
                  </div>
                  <div className="flex items-center justify-between text-[#445564]">
                    <span>Amount logged</span>
                    <span className="font-mono font-bold text-[#225BFF]">Rs. 240.00</span>
                  </div>
                </div>
                <Button
                  label="Open Live Workspace"
                  variant="secondary"
                  size="sm"
                  width="full"
                  onClick={onTryGuest || onLogin}
                />
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
