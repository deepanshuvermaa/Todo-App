import React from 'react';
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
import Screen from '@/components/Screen';

const FEATURES = [
  {
    Icon: CheckSquare,
    title: 'Tasks',
    description: 'Track daily tasks with automatic rollover for unfinished items and drag-and-drop time blocking.'
  },
  {
    Icon: Cloud,
    title: 'Sync',
    description: 'Writes stay on this device first. Sign in to sync them across desktop and phone.'
  },
  {
    Icon: DollarSign,
    title: 'Money',
    description: 'Log spend, set category budgets, and scan a receipt into an expense.'
  },
  {
    Icon: Utensils,
    title: 'Meals',
    description: 'Log daily meals and track calories with weekly meal plans.'
  },
  {
    Icon: Target,
    title: 'Habits',
    description: 'Build lasting habits with daily check-ins and streaks.'
  },
  {
    Icon: FileText,
    title: 'Notes',
    description: 'Rich Markdown and code notes with folders, tags, and instant Ctrl+K command search.'
  },
  {
    Icon: BookOpen,
    title: 'Journal',
    description: 'Reflect daily with mood check-ins, structured prompts, and personal growth timelines.'
  },
  {
    Icon: Phone,
    title: 'Reminders',
    description: 'Follow up reliably with contacts via prioritized call schedules and Google Contacts sync.'
  },
  {
    Icon: Trophy,
    title: 'Bucket list',
    description: 'Track long-term milestones, itineraries, and life goals with step-by-step progress.'
  },
  {
    Icon: ScanText,
    title: 'Scan text',
    description: 'Extract structured tasks, notes, and receipts directly in the browser without external uploads.'
  },
  {
    Icon: Link2,
    title: 'Links',
    description: 'Organize bookmarks and share articles directly into LIFE from mobile.'
  },
  {
    Icon: Film,
    title: 'Movies',
    description: 'Discover tailored films and maintain a focused personal watchlist.'
  },
  {
    Icon: Smartphone,
    title: 'Install',
    description: 'Install on desktop or mobile with full offline resilience and fast startup.'
  },
  {
    Icon: Moon,
    title: 'Dark mode',
    description: 'Light canvas by day, dark canvas at night. Switch from the header.'
  },
  {
    Icon: BellRing,
    title: 'Focus',
    description: 'Pomodoro timers, customizable chimes, and desktop notifications built in.'
  },
  {
    Icon: Lock,
    title: 'Privacy',
    description: 'User-isolated local IndexedDB vault with explicit export and optional Google connectors.'
  }
];

const About = () => {
  const {
    tasks = [],
    expenses = [],
    notes = [],
    habits = [],
    isAuthenticated
  } = useAppStore();

  const completedTasks = tasks.filter((t) => t.completed).length;

  return (
    <Screen title="About" meta="Tasks, money, habits, notes, and the rest of the day in one workspace.">

      {isAuthenticated && (
        <section className="life-section">
          <h2>Workspace</h2>
          {[
            { label: 'Tasks', value: tasks.length },
            { label: 'Completed', value: completedTasks },
            { label: 'Expenses', value: expenses.length },
            { label: 'Notes', value: notes.length },
            { label: 'Habits', value: habits.length }
          ].map((stat) => (
            <div key={stat.label} className="life-plain-row">
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </div>
          ))}
        </section>
      )}

      <section className="life-section">
        <h2>What this workspace holds</h2>
        {FEATURES.map((feature) => (
          <div key={feature.title} className="life-plain-row">
            <div>
              <strong>{feature.title}</strong>
              <p className="life-quiet">{feature.description}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="life-section">
        <h2>Getting started</h2>
        <p className="life-quiet">Capture a task, expense, reminder, meal, or note from Today.</p>
        <p className="life-quiet">Open Tasks to plan the day and schedule time.</p>
        <p className="life-quiet">Press Ctrl+K to jump anywhere in the workspace.</p>
        <p className="life-quiet">Connect Google apps from Settings when you want sync.</p>
      </section>
    </Screen>
  );
};

export default About;
