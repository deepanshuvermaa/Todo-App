import React from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import {
  CheckSquare,
  Cloud,
  DollarSign,
  Utensils,
  Target,
  FileText,
  BookOpen,
  Phone,
  Trophy,
  ScanText,
  Link2,
  Film,
  Smartphone,
  Moon,
  BellRing,
  Lock
} from 'lucide-react';
import useAppStore from '@/store/useAppStore';

const FEATURES = [
  {
    Icon: CheckSquare,
    title: 'Smart Task Management',
    description: 'Track daily tasks with automatic rollover for unfinished items and drag-and-drop time blocking.'
  },
  {
    Icon: Cloud,
    title: 'Cloudflare Edge Sync',
    description: 'Instant local writes paired with authenticated sync across all your devices via Cloudflare D1.'
  },
  {
    Icon: DollarSign,
    title: 'Expense Tracking & OCR',
    description: 'Comprehensive expense tracking with category budgets, OCR receipt scanning, and spend analytics.'
  },
  {
    Icon: Utensils,
    title: 'Meal & Nutrition Logging',
    description: 'Log daily meals and track calories with weekly meal plans.'
  },
  {
    Icon: Target,
    title: 'Atomic Habit Formation',
    description: 'Build lasting habits with consistency heatmaps, streaks, and visual momentum indicators.'
  },
  {
    Icon: FileText,
    title: 'Structured Notes Vault',
    description: 'Rich Markdown and code notes with folders, tags, and instant Ctrl+K command search.'
  },
  {
    Icon: BookOpen,
    title: 'Daily Journaling',
    description: 'Reflect daily with mood check-ins, structured prompts, and personal growth timelines.'
  },
  {
    Icon: Phone,
    title: 'Call Reminders',
    description: 'Follow up reliably with contacts via prioritized call schedules and Google Contacts sync.'
  },
  {
    Icon: Trophy,
    title: 'Bucket List Goals',
    description: 'Track long-term milestones, itineraries, and life goals with step-by-step progress.'
  },
  {
    Icon: ScanText,
    title: 'On-Device OCR Extract',
    description: 'Extract structured tasks, notes, and receipts directly in the browser without external uploads.'
  },
  {
    Icon: Link2,
    title: 'Saved Links & Share Target',
    description: 'Organize bookmarks and share articles directly into Astryx from mobile.'
  },
  {
    Icon: Film,
    title: 'Watchlist Curation',
    description: 'Discover tailored films and maintain a focused personal watchlist.'
  },
  {
    Icon: Smartphone,
    title: 'Installable PWA',
    description: 'Install on desktop or mobile with full offline resilience and fast startup.'
  },
  {
    Icon: Moon,
    title: 'Astryx Carbon Dark Mode',
    description: 'Balanced light and pure carbon dark surfaces engineered for long daily sessions.'
  },
  {
    Icon: BellRing,
    title: 'Alarms & Focus Timer',
    description: 'Pomodoro timers, customizable chimes, and desktop notifications built in.'
  },
  {
    Icon: Lock,
    title: 'Privacy First',
    description: 'User-isolated local IndexedDB vault with explicit export and optional Google connectors.'
  }
];

const About = () => {
  const {
    tasks = [],
    expenses = [],
    notes = [],
    habits = [],
    isAuthenticated,
    userEmail
  } = useAppStore();

  const completedTasks = tasks.filter((t) => t.completed).length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="text-center space-y-2 py-2">
        <div className="flex justify-center">
          <Badge label="Astryx Personal OS · v2.0" variant="blue" />
        </div>
        <Heading level={1} weight="bold">About Astryx</Heading>
        <Text type="body" color="secondary">
          A calm personal operating system designed with Astryx UI to unify tasks, expenses, habits, notes, and daily focus.
        </Text>
      </div>

      {isAuthenticated && (
        <Card elevation="low" padding={5}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Heading level={3} weight="semibold">Your Workspace Snapshot</Heading>
              {userEmail && <Badge label={userEmail} variant="neutral" />}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: 'Total Tasks', value: tasks.length },
                { label: 'Completed', value: completedTasks },
                { label: 'Expenses', value: expenses.length },
                { label: 'Notes', value: notes.length },
                { label: 'Habits', value: habits.length }
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-3 rounded-xl border border-black/[0.06] dark:border-white/[0.08] text-center"
                >
                  <div className="text-2xl font-bold font-mono">{stat.value}</div>
                  <Text type="supporting" color="secondary">{stat.label}</Text>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      <div className="space-y-3">
        <Heading level={2} weight="bold">Core Capabilities</Heading>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((feature) => {
            const FeatureIcon = feature.Icon;
            return (
              <Card key={feature.title} elevation="low" padding={4} height="100%">
                <div className="space-y-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#E6F0FF] dark:bg-blue-500/15 text-[#225BFF] flex items-center justify-center">
                    <FeatureIcon size={18} />
                  </div>
                  <Heading level={4} weight="semibold">{feature.title}</Heading>
                  <Text type="supporting" color="secondary">{feature.description}</Text>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card elevation="low" padding={5}>
          <div className="space-y-3">
            <Heading level={3} weight="semibold">Why Astryx</Heading>
            <Text type="supporting" color="secondary">
              Instead of juggling disconnected to-do lists, spreadsheets, and note apps, Astryx brings your daily execution pipeline into one calm keyboard-friendly shell.
            </Text>
            <Text type="supporting" color="secondary">
              Every write saves immediately in IndexedDB for zero-latency responsiveness, with optional authenticated Cloudflare D1 edge sync and Google ecosystem connectors.
            </Text>
          </div>
        </Card>

        <Card elevation="low" padding={5}>
          <div className="space-y-3">
            <Heading level={3} weight="semibold">Getting Started</Heading>
            <div className="space-y-2 text-sm">
              <div className="flex items-start gap-2.5">
                <Badge label="1" variant="blue" />
                <Text type="supporting" color="secondary">Dictate or type natural commands in the Overview capture bar.</Text>
              </div>
              <div className="flex items-start gap-2.5">
                <Badge label="2" variant="blue" />
                <Text type="supporting" color="secondary">Organize today&apos;s queue on Tasks and schedule time blocks cleanly.</Text>
              </div>
              <div className="flex items-start gap-2.5">
                <Badge label="3" variant="blue" />
                <Text type="supporting" color="secondary">Press Ctrl+K anywhere to jump between tasks, notes, and receipts.</Text>
              </div>
              <div className="flex items-start gap-2.5">
                <Badge label="4" variant="blue" />
                <Text type="supporting" color="secondary">Connect Google Calendar, Tasks, Contacts, or Drive from Settings.</Text>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default About;
