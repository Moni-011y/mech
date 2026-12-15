import { useCallback, useEffect, useState } from 'react';

export interface TopicRef {
  id: string;
  num: string;
  title: string;
  /** opens a dedicated lesson page instead of scrolling */
  page?: string;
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
      { id: 'sm-1-2', num: '1.2', title: 'Industrial Applications' },
      { id: 'sm-1-3', num: '1.3', title: 'Common Sheet Metal Materials' },
    ],
  },
  {
    id: 'sm-ch2',
    num: '02',
    title: 'Sheet Metal Fundamentals',
    short: 'Fundamentals',
    topics: [
      { id: 'sm-2-1', num: '2.1', title: 'Important Sheet Metal Terms' },
      { id: 'sm-2-2', num: '2.2', title: 'Why These Terms Matter' },
    ],
  },
  {
    id: 'sm-ch3',
    num: '03',
    title: 'X, Y, Z Factors and K-Factor',
    short: 'X, Y, Z & K',
    topics: [
      { id: 'sm-3', num: '3', title: 'X, Y and Z Factors' },
      { id: 'sm-4', num: '4', title: 'K-Factor' },
    ],
  },
  {
    id: 'sm-ch4',
    num: '04',
    title: 'Bend Allowance and Bend Deduction',
    short: 'BA & BD',
    topics: [
      { id: 'sm-5', num: '5', title: 'Bend Allowance (BA)', page: '/topics/sheet-metal/bend-allowance' },
      { id: 'sm-6', num: '6', title: 'Bend Deduction (BD)', page: '/topics/sheet-metal/bend-deduction' },
    ],
  },
  {
    id: 'sm-ch5',
    num: '05',
    title: 'Bending Radius and Flat Pattern',
    short: 'Radius & Flat',
    topics: [
      { id: 'sm-7', num: '7', title: 'Bending Radius', page: '/topics/sheet-metal/bending-radius' },
      { id: 'sm-8', num: '8', title: 'Flattening and Flat Pattern Calculation', page: '/topics/sheet-metal/flat-pattern' },
    ],
  },
  {
    id: 'sm-ch6',
    num: '06',
    title: 'Worked Example and SolidWorks Workflow',
    short: 'Practice',
    topics: [
      { id: 'sm-9', num: '9', title: 'Worked Example – L Bracket' },
      { id: 'sm-10', num: '10', title: 'SolidWorks Sheet Metal Workflow', page: '/topics/sheet-metal/solidworks' },
      { id: 'sm-11', num: '11', title: 'Exercise – U-Channel Design' },
    ],
  },
  {
    id: 'sm-ch7',
    num: '07',
    title: 'Industry Practice and Careers',
    short: 'Industry',
    topics: [
      { id: 'sm-12', num: '12', title: 'Industrial Best Practices' },
      { id: 'sm-13', num: '13', title: 'Career Opportunities' },
    ],
  },
];

const KEY = 'lasak-sm-fundamentals-v2-done';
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
