import { useCallback, useEffect, useState } from 'react';

export interface TopicRef {
  id: string;
  num: string;
  title: string;
}
export interface ChapterRef {
  id: string;
  num: string;
  title: string;
  short: string;
  topics: TopicRef[];
}

export const CHAPTERS: ChapterRef[] = [
  {
    id: 'sm-ch1',
    num: '01',
    title: 'Introduction to Sheet Metal',
    short: 'Introduction',
    topics: [
      { id: 'sm-1-1', num: '1.1', title: 'What is Sheet Metal?' },
      { id: 'sm-1-2', num: '1.2', title: 'Applications of Sheet Metal' },
      { id: 'sm-1-3', num: '1.3', title: 'Common Sheet Metal Materials' },
    ],
  },
  {
    id: 'sm-ch2',
    num: '02',
    title: 'Sheet Metal Fundamentals',
    short: 'Fundamentals',
    topics: [
      { id: 'sm-2-1', num: '2.1', title: 'Understanding Sheet Thickness' },
      { id: 'sm-2-2', num: '2.2', title: 'What Happens When Sheet Metal Is Bent?' },
      { id: 'sm-2-3', num: '2.3', title: 'Understanding Bending Radius' },
      { id: 'sm-2-4', num: '2.4', title: 'Understanding Bend Angle' },
      { id: 'sm-2-5', num: '2.5', title: 'Understanding Flange Length' },
      { id: 'sm-2-6', num: '2.6', title: 'Understanding the Bend Region' },
      { id: 'sm-2-7', num: '2.7', title: 'What is a Flat Pattern?' },
    ],
  },
  {
    id: 'sm-ch3',
    num: '03',
    title: 'X, Y, Z Factors and K-Factor',
    short: 'X, Y, Z & K-Factor',
    topics: [
      { id: 'sm-3-1', num: '3.1', title: 'K-Factor' },
      { id: 'sm-3-2', num: '3.2', title: 'What are X, Y and Z Factors?' },
      { id: 'sm-3-3', num: '3.3', title: 'How K-Factor Affects the Flat Pattern' },
    ],
  },
];

const KEY = 'lasak-sm-fundamentals-done';
const EVT = 'sm-progress';

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** completed chapter ids, persisted in localStorage and shared between components */
export function useSmProgress() {
  const [done, setDone] = useState<string[]>(() => (typeof window === 'undefined' ? [] : read()));
  useEffect(() => {
    const sync = () => setDone(read());
    window.addEventListener(EVT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const toggle = useCallback((id: string) => {
    const cur = read();
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable: keep in memory only */
    }
    setDone(next);
    window.dispatchEvent(new Event(EVT));
  }, []);
  const pct = Math.round((done.filter((d) => CHAPTERS.some((c) => c.id === d)).length / CHAPTERS.length) * 100);
  return { done, toggle, pct };
}

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - 140;
  window.scrollTo({ top: y, behavior: 'smooth' });
}
