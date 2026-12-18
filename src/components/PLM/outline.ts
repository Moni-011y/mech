import { useCallback, useEffect, useState } from 'react';

/* Structure of the LASAK Edu "Product Lifecycle Management (PLM)" book — 3 parts, 7 chapters. */

export interface Sub {
  id: string; // '2.5'
  title: string;
}
export interface Chapter {
  id: string; // 'ch2'
  num: number;
  title: string;
  subs: Sub[];
}
export interface Part {
  id: string;
  num: number;
  title: string;
  chapters: Chapter[];
}

export const PARTS: Part[] = [
  {
    id: 'p1',
    num: 1,
    title: 'Introduction to PLM',
    chapters: [
      {
        id: 'ch1',
        num: 1,
        title: 'Introduction to Product Lifecycle Management',
        subs: [
          { id: '1.1', title: 'What is a Product?' },
          { id: '1.2', title: 'What is Product Lifecycle?' },
          { id: '1.3', title: 'What is Product Lifecycle Management?' },
          { id: '1.4', title: 'Difference Between Product Lifecycle and PLM' },
        ],
      },
      {
        id: 'ch2',
        num: 2,
        title: 'Basic Concepts and Terminologies of PLM',
        subs: [
          { id: '2.1', title: 'Product Data Management (PDM)' },
          { id: '2.2', title: 'Computer-Aided Design (CAD)' },
          { id: '2.3', title: 'Computer-Aided Manufacturing (CAM)' },
          { id: '2.4', title: 'Computer-Aided Engineering (CAE)' },
          { id: '2.5', title: 'Bill of Materials (BOM)' },
          { id: '2.6', title: 'Engineering Change Management (ECM)' },
          { id: '2.7', title: 'Revision Control' },
          { id: '2.8', title: 'Engineering Change Order (ECO)' },
          { id: '2.9', title: 'Engineering Change Request (ECR)' },
          { id: '2.10', title: 'Product Structure' },
          { id: '2.11', title: 'Workflow Management' },
          { id: '2.12', title: 'Digital Thread' },
        ],
      },
    ],
  },
  {
    id: 'p2',
    num: 2,
    title: 'Why Do Industries Need PLM?',
    chapters: [
      {
        id: 'ch3',
        num: 3,
        title: 'Why is PLM Required?',
        subs: [
          { id: '3.1', title: 'Introduction' },
          { id: '3.2', title: 'To Manage Engineering Data' },
          { id: '3.3', title: 'To Avoid Design Errors' },
          { id: '3.4', title: 'To Improve Communication' },
          { id: '3.5', title: 'To Reduce Product Development Time' },
          { id: '3.6', title: 'To Maintain Product Quality' },
          { id: '3.7', title: 'To Manage Product Changes' },
          { id: '3.8', title: 'To Support Global Collaboration' },
        ],
      },
      {
        id: 'ch4',
        num: 4,
        title: 'Benefits of PLM',
        subs: [
          { id: '4.1', title: 'Centralized Product Information' },
          { id: '4.2', title: 'Improved Team Collaboration' },
          { id: '4.3', title: 'Reduced Manufacturing Cost' },
          { id: '4.4', title: 'Faster Product Development' },
          { id: '4.5', title: 'Better Product Quality' },
          { id: '4.6', title: 'Better Decision-Making' },
          { id: '4.7', title: 'Improved Regulatory Compliance and Traceability' },
        ],
      },
      {
        id: 'ch5',
        num: 5,
        title: 'Advantages and Disadvantages of PLM',
        subs: [
          { id: '5.1', title: 'Advantages of PLM' },
          { id: '5.2', title: 'Disadvantages of PLM' },
          { id: '5.3', title: 'Advantages vs Disadvantages – Summary' },
        ],
      },
    ],
  },
  {
    id: 'p3',
    num: 3,
    title: 'Product Lifecycle Stages',
    chapters: [
      {
        id: 'ch6',
        num: 6,
        title: 'Different Stages of Product Lifecycle',
        subs: [
          { id: '6.1', title: 'Stage 1 – Idea and Concept Development' },
          { id: '6.2', title: 'Stage 2 – Product Design' },
          { id: '6.3', title: 'Stage 3 – Product Development and Testing' },
          { id: '6.4', title: 'Stage 4 – Manufacturing and Production' },
          { id: '6.5', title: 'Stage 5 – Sales, Service and Maintenance' },
          { id: '6.6', title: 'Stage 6 – Product End-of-Life Management' },
        ],
      },
      {
        id: 'ch7',
        num: 7,
        title: 'Product Design and Engineering in PLM',
        subs: [
          { id: '7.1', title: 'Design Requirements' },
          { id: '7.2', title: '2D Drawing and 3D Modelling' },
          { id: '7.3', title: 'Design Validation' },
          { id: '7.4', title: 'Design Review' },
        ],
      },
    ],
  },
];

export const CHAPTERS = PARTS.flatMap((p) => p.chapters);
export const ALL_SUBS = CHAPTERS.flatMap((c) => c.subs.map((s) => ({ ...s, chapter: c, part: PARTS.find((p) => p.chapters.includes(c))! })));
export type FlatSub = (typeof ALL_SUBS)[number];

/** the six lifecycle stages (§1.2) */
export const STAGES = [
  { short: 'Idea', title: 'Idea and concept development' },
  { short: 'Design', title: 'Product design' },
  { short: 'Develop & test', title: 'Product development and testing' },
  { short: 'Manufacture', title: 'Manufacturing' },
  { short: 'Sales & service', title: 'Sales, service, and maintenance' },
  { short: 'End-of-life', title: 'End-of-life management' },
];

export const BASE = '/topics/plm';
export const subPath = (id: string) => `${BASE}/${id.replace('.', '-')}`;
export const idFromPath = (pathname: string) => {
  const m = pathname.match(/^\/topics\/plm\/(\d+)-(\d+)/);
  const id = m ? `${m[1]}.${m[2]}` : null;
  return id && ALL_SUBS.some((s) => s.id === id) ? id : null;
};

/* ───── progress (localStorage) ───── */
const KEY = 'lasak-plm-v1-done';
const read = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

export function usePlmProgress() {
  const [done, setDone] = useState<string[]>(read);
  useEffect(() => {
    const on = (e: StorageEvent) => e.key === KEY && setDone(read());
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, []);
  const save = (next: string[]) => {
    setDone(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  };
  const mark = useCallback((id: string, on = true) => {
    const cur = read();
    save(on ? Array.from(new Set([...cur, id])) : cur.filter((x) => x !== id));
  }, []);
  const reset = useCallback(() => save([]), []);
  return { done, mark, reset };
}

export const chapterDone = (c: Chapter, done: string[]) => c.subs.every((s) => done.includes(s.id));
export const chapterCount = (c: Chapter, done: string[]) => c.subs.filter((s) => done.includes(s.id)).length;
