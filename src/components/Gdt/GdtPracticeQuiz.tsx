import React, { useState } from 'react';

export type QuestionType = 'single' | 'multi' | 'boolean';

export interface QuizOption {
  id: string;
  label: string;
  explanation: string;
}

export interface QuizQuestion {
  id: number;
  type: QuestionType;
  question: string;
  options: QuizOption[];
  correctIds: string[];
  correctExplanation: string;
}

export const GDT_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    type: 'single',
    question: 'What is the primary purpose of GD&T in engineering drawings?',
    options: [
      {
        id: 'A',
        label: 'To select machine tools',
        explanation:
          'Machine tool selection is a manufacturing process planning decision made by machinists or process engineers, not the primary purpose of GD&T.',
      },
      {
        id: 'B',
        label: 'To control geometric variation',
        explanation:
          'GD&T defines allowable limits of form, orientation, location, and runout so parts function properly and assemble reliably.',
      },
      {
        id: 'C',
        label: 'To calculate production cost',
        explanation:
          'While tighter tolerances can affect cost, GD&T itself is a geometric specification language, not a cost-calculation tool.',
      },
      {
        id: 'D',
        label: 'To specify only material hardness',
        explanation:
          'Material hardness and heat-treatment requirements are specified in drawing notes or material callouts, not by GD&T.',
      },
    ],
    correctIds: ['B'],
    correctExplanation:
      'GD&T (Geometric Dimensioning and Tolerancing) provides a precise symbolic language on engineering drawings to control allowable geometric variation in form, orientation, location, and runout.',
  },
  {
    id: 2,
    type: 'single',
    question: 'Which GD&T tolerance controls how straight a line element or axis is?',
    options: [
      {
        id: 'A',
        label: 'Circularity',
        explanation:
          'Circularity controls how close a circular cross-section is to a true circle, not how straight a line element or axis is.',
      },
      {
        id: 'B',
        label: 'Flatness',
        explanation:
          'Flatness controls an entire 3D surface between two parallel planes, whereas straightness applies to a line element or axis.',
      },
      {
        id: 'C',
        label: 'Perpendicularity',
        explanation:
          'Perpendicularity is an orientation tolerance that controls a feature at 90° to a datum, not straightness.',
      },
      {
        id: 'D',
        label: 'Straightness',
        explanation:
          'Straightness is a form tolerance that controls how straight a surface line element or a feature axis is.',
      },
    ],
    correctIds: ['D'],
    correctExplanation:
      'Straightness is a form tolerance (⏤) that ensures a line element on a surface or the axis of a cylindrical feature lies within a specified straightness zone.',
  },
  {
    id: 3,
    type: 'single',
    question: 'Which tolerance controls the flatness of a surface?',
    options: [
      {
        id: 'A',
        label: 'Position',
        explanation:
          'Position controls the location of features (like holes or pins) relative to datums, not the flatness of a surface.',
      },
      {
        id: 'B',
        label: 'Parallelism',
        explanation:
          'Parallelism controls how parallel a surface or axis is to a datum plane or axis, rather than standalone surface flatness.',
      },
      {
        id: 'C',
        label: 'Flatness',
        explanation:
          'Flatness controls how flat a surface is by requiring all points on the surface to lie between two parallel planes.',
      },
      {
        id: 'D',
        label: 'Circular runout',
        explanation:
          'Circular runout measures surface variation as a part rotates around a datum axis, not standalone surface flatness.',
      },
    ],
    correctIds: ['C'],
    correctExplanation:
      'Flatness (⏥) is a form tolerance that defines a tolerance zone between two parallel planes within which the entire surface must lie.',
  },
  {
    id: 4,
    type: 'single',
    question: 'Which GD&T control applies to each circular cross-section of a cylindrical part?',
    options: [
      {
        id: 'A',
        label: 'Total runout',
        explanation:
          'Total runout evaluates the entire surface simultaneously relative to a datum axis as the part rotates, not individual standalone cross-sections.',
      },
      {
        id: 'B',
        label: 'Circularity',
        explanation:
          'Circularity (roundness) evaluates each individual circular cross-section independently to ensure it lies between two concentric circles.',
      },
      {
        id: 'C',
        label: 'Cylindricity',
        explanation:
          'Cylindricity evaluates the entire 3D cylindrical surface at once (both roundness and straightness/taper), not each cross-section independently.',
      },
      {
        id: 'D',
        label: 'Straightness',
        explanation:
          'Straightness controls a line element or axis, not the roundness of circular cross-sections.',
      },
    ],
    correctIds: ['B'],
    correctExplanation:
      'Circularity (○) is a 2D form tolerance applied to each circular cross-section perpendicular to the axis, ensuring each slice is round within two concentric circles.',
  },
  {
    id: 5,
    type: 'single',
    question: 'What does cylindricity control?',
    options: [
      {
        id: 'A',
        label: 'The overall cylindrical surface form',
        explanation:
          'Cylindricity evaluates the complete 3D cylindrical surface, controlling roundness, straightness, and taper all at once.',
      },
      {
        id: 'B',
        label: 'The angle between two surfaces',
        explanation:
          'The angle between two surfaces is controlled by angularity or perpendicularity, not cylindricity.',
      },
      {
        id: 'C',
        label: 'Only one circular cross-section',
        explanation:
          'One circular cross-section is evaluated using circularity. Cylindricity evaluates the complete cylindrical surface, including its form along the length and around the circumference.',
      },
      {
        id: 'D',
        label: 'Only the diameter of a shaft',
        explanation:
          'Diameter is controlled by a linear size dimension and tolerance (e.g., Ø20 ±0.05), whereas cylindricity controls the 3D form of the cylinder.',
      },
    ],
    correctIds: ['A'],
    correctExplanation:
      'Cylindricity (⌭) is a 3D form tolerance that requires the entire cylindrical surface to lie between two coaxial cylinders.',
  },
  {
    id: 6,
    type: 'single',
    question: 'Which group contains only form tolerances?',
    options: [
      {
        id: 'A',
        label: 'Profile of a line, parallelism, flatness, position',
        explanation:
          'Parallelism is an orientation tolerance, position is a location tolerance, and profile of a line is a profile tolerance — not all are form tolerances.',
      },
      {
        id: 'B',
        label: 'Position, concentricity, symmetry, runout',
        explanation:
          'Position, concentricity, and symmetry are location tolerances, and runout is a runout tolerance — none of these are form tolerances.',
      },
      {
        id: 'C',
        label: 'Straightness, flatness, circularity, cylindricity',
        explanation:
          'These four are the exact four form tolerances in GD&T, and none of them require a datum reference.',
      },
      {
        id: 'D',
        label: 'Parallelism, perpendicularity, angularity, position',
        explanation:
          'Parallelism, perpendicularity, and angularity are orientation tolerances, and position is a location tolerance.',
      },
    ],
    correctIds: ['C'],
    correctExplanation:
      'The four form tolerances in GD&T are Straightness, Flatness, Circularity, and Cylindricity. They control a feature’s own shape without needing a datum.',
  },
  {
    id: 7,
    type: 'single',
    question: 'What is a datum in GD&T?',
    options: [
      {
        id: 'A',
        label: 'A surface finish value',
        explanation:
          'Surface finish (roughness) is specified with a surface texture symbol (e.g., Ra), not a datum.',
      },
      {
        id: 'B',
        label: 'A theoretically exact reference',
        explanation:
          'A datum is a theoretically exact point, axis, line, or plane derived from a physical datum feature, used to establish a reference frame for measurements.',
      },
      {
        id: 'C',
        label: 'A material specification',
        explanation:
          'Material specifications are listed in the title block or drawing notes, not as datums.',
      },
      {
        id: 'D',
        label: 'A machining allowance',
        explanation:
          'Machining allowance is extra stock left for finishing operations, whereas a datum is a geometric reference.',
      },
    ],
    correctIds: ['B'],
    correctExplanation:
      'A datum is a theoretically exact reference (point, axis, or plane) from which dimensions and geometric tolerances are measured.',
  },
  {
    id: 8,
    type: 'single',
    question: 'Which tolerance controls the orientation of a surface or feature at 90° to a datum?',
    options: [
      {
        id: 'A',
        label: 'Flatness',
        explanation:
          'Flatness controls only the form of a single surface and does not reference a datum or a 90° angle.',
      },
      {
        id: 'B',
        label: 'Perpendicularity',
        explanation:
          'Perpendicularity controls a surface, axis, or center plane at an exact 90° angle to a datum.',
      },
      {
        id: 'C',
        label: 'Angularity',
        explanation:
          'Angularity controls a feature at a specified basic angle other than 0° or 90° to a datum.',
      },
      {
        id: 'D',
        label: 'Parallelism',
        explanation:
          'Parallelism controls a feature at 0° (parallel) to a datum, not 90°.',
      },
    ],
    correctIds: ['B'],
    correctExplanation:
      'Perpendicularity (⊾) is an orientation tolerance that keeps a surface or axis at 90° to the specified datum.',
  },
  {
    id: 9,
    type: 'single',
    question: 'Which tolerance controls whether two features are parallel to each other relative to a datum?',
    options: [
      {
        id: 'A',
        label: 'Position',
        explanation:
          'Position controls the location of a feature’s center or axis relative to datums, not parallelism.',
      },
      {
        id: 'B',
        label: 'Cylindricity',
        explanation:
          'Cylindricity controls the 3D form of a single cylindrical surface without a datum.',
      },
      {
        id: 'C',
        label: 'Parallelism',
        explanation:
          'Parallelism controls a surface or axis so it remains equidistant (0° orientation) to a datum plane or axis.',
      },
      {
        id: 'D',
        label: 'Circularity',
        explanation:
          'Circularity controls the 2D roundness of a circular cross-section, not parallelism between features.',
      },
    ],
    correctIds: ['C'],
    correctExplanation:
      'Parallelism (∥) is an orientation tolerance that ensures a surface or axis is parallel to a datum reference.',
  },
  {
    id: 10,
    type: 'single',
    question: 'Which GD&T tolerance is commonly used to control the location of a hole pattern?',
    options: [
      {
        id: 'A',
        label: 'Position',
        explanation:
          'Position (true position) is the standard GD&T control for locating holes and hole patterns using basic dimensions and a datum reference frame.',
      },
      {
        id: 'B',
        label: 'Straightness',
        explanation:
          'Straightness only controls how straight a line element or axis is, not where a hole pattern is located.',
      },
      {
        id: 'C',
        label: 'Circularity',
        explanation:
          'Circularity only controls the roundness of a circular cross-section, not hole pattern location.',
      },
      {
        id: 'D',
        label: 'Flatness',
        explanation:
          'Flatness controls the form of a planar surface, not the location of holes.',
      },
    ],
    correctIds: ['A'],
    correctExplanation:
      'Position (⊕) is used to control the exact location of holes and hole patterns relative to datums.',
  },
  {
    id: 11,
    type: 'single',
    question: 'What does a Feature Control Frame communicate?',
    options: [
      {
        id: 'A',
        label: 'Only the part quantity',
        explanation:
          'Part quantity is shown in the bill of materials (BOM) or title block, not in a Feature Control Frame.',
      },
      {
        id: 'B',
        label: 'Only the component material',
        explanation:
          'Component material is specified in the title block or material notes, not in a Feature Control Frame.',
      },
      {
        id: 'C',
        label: 'Geometric control and its requirements',
        explanation:
          'A Feature Control Frame specifies the geometric characteristic symbol, tolerance zone shape and value, material condition modifiers, and datum references.',
      },
      {
        id: 'D',
        label: 'Only the surface roughness',
        explanation:
          'Surface roughness is communicated by a surface finish symbol, not a Feature Control Frame.',
      },
    ],
    correctIds: ['C'],
    correctExplanation:
      'A Feature Control Frame (FCF) is the rectangular box in GD&T that communicates the geometric control type, tolerance value, modifiers, and datum references.',
  },
  {
    id: 12,
    type: 'single',
    question: 'In a Feature Control Frame, what does the geometric characteristic symbol identify?',
    options: [
      {
        id: 'A',
        label: 'The inspection instrument',
        explanation:
          'GD&T symbols define the required geometry, not which specific inspection tool (e.g., CMM or micrometer) must be used.',
      },
      {
        id: 'B',
        label: 'The drawing revision',
        explanation:
          'Drawing revisions are tracked in the title block or revision table, not inside a Feature Control Frame.',
      },
      {
        id: 'C',
        label: 'The material grade',
        explanation:
          'Material grade is stated in the drawing’s material specification, not by the geometric characteristic symbol.',
      },
      {
        id: 'D',
        label: 'The type of geometric control',
        explanation:
          'The first compartment of a Feature Control Frame holds the geometric characteristic symbol (such as ⏥ for flatness or ⊕ for position), identifying the type of control.',
      },
    ],
    correctIds: ['D'],
    correctExplanation:
      'The geometric characteristic symbol in the first box of the Feature Control Frame identifies which geometric control (e.g., flatness, perpendicularity, position) is being applied.',
  },
  {
    id: 13,
    type: 'single',
    question: 'Which standard is specifically associated with Dimensioning and Tolerancing?',
    options: [
      {
        id: 'A',
        label: 'ISO 9001',
        explanation:
          'ISO 9001 is a Quality Management System (QMS) standard, not a dimensioning and tolerancing standard.',
      },
      {
        id: 'B',
        label: 'ASME Y14.5',
        explanation:
          'ASME Y14.5 is the primary North American standard for Dimensioning and Tolerancing (GD&T).',
      },
      {
        id: 'C',
        label: 'ISO 45001',
        explanation:
          'ISO 45001 is an Occupational Health and Safety management standard, not a GD&T standard.',
      },
      {
        id: 'D',
        label: 'ISO 14001',
        explanation:
          'ISO 14001 is an Environmental Management System standard, not a GD&T standard.',
      },
    ],
    correctIds: ['B'],
    correctExplanation:
      'ASME Y14.5 is the authoritative standard for Dimensioning and Tolerancing, defining GD&T symbols, rules, and practices.',
  },
  {
    id: 14,
    type: 'single',
    question: 'Which ISO standard is associated with geometrical tolerancing?',
    options: [
      {
        id: 'A',
        label: 'ISO 45001',
        explanation:
          'ISO 45001 covers Occupational Health and Safety management systems, not geometrical tolerancing.',
      },
      {
        id: 'B',
        label: 'ISO 9001',
        explanation:
          'ISO 9001 covers Quality Management Systems, not geometrical tolerancing.',
      },
      {
        id: 'C',
        label: 'ISO 1101',
        explanation:
          'ISO 1101 is the international GPS (Geometrical Product Specifications) standard for geometrical tolerancing.',
      },
      {
        id: 'D',
        label: 'ISO 14001',
        explanation:
          'ISO 14001 covers Environmental Management Systems, not geometrical tolerancing.',
      },
    ],
    correctIds: ['C'],
    correctExplanation:
      'ISO 1101 is the international standard for geometrical tolerancing (tolerances of form, orientation, location, and runout).',
  },
  {
    id: 15,
    type: 'single',
    question: 'Which GD&T control is used to evaluate variation of a surface while a component rotates about a datum axis?',
    options: [
      {
        id: 'A',
        label: 'Runout',
        explanation:
          'Runout (circular or total) measures how much a surface varies as the part is rotated 360° around a datum axis.',
      },
      {
        id: 'B',
        label: 'Position',
        explanation:
          'Position controls the location of a feature’s axis or center plane, not rotational surface variation.',
      },
      {
        id: 'C',
        label: 'Straightness',
        explanation:
          'Straightness checks a line element or axis without rotating the part around a datum axis.',
      },
      {
        id: 'D',
        label: 'Flatness',
        explanation:
          'Flatness checks a planar surface’s form without any datum axis or rotation.',
      },
    ],
    correctIds: ['A'],
    correctExplanation:
      'Runout (↗ circular runout and ⇗ total runout) evaluates surface variation relative to a datum axis as the component rotates 360°.',
  },
  {
    id: 16,
    type: 'single',
    question: 'What is the main difference between circularity and cylindricity?',
    options: [
      {
        id: 'A',
        label: 'Circularity controls position; cylindricity controls orientation',
        explanation:
          'Neither circularity nor cylindricity controls position or orientation — both are form tolerances.',
      },
      {
        id: 'B',
        label: 'Circularity is 2D; cylindricity is 3D',
        explanation:
          'Circularity evaluates each 2D circular cross-section independently, while cylindricity evaluates the entire 3D cylindrical surface at once.',
      },
      {
        id: 'C',
        label: 'Both controls are identical',
        explanation:
          'They are not identical: circularity checks 2D roundness slice-by-slice, whereas cylindricity checks the full 3D cylinder (roundness, straightness, and taper).',
      },
      {
        id: 'D',
        label: 'Cylindricity requires a datum; circularity does not',
        explanation:
          'Both circularity and cylindricity are form tolerances, so neither requires a datum reference.',
      },
    ],
    correctIds: ['B'],
    correctExplanation:
      'Circularity is a 2D form control applied to individual cross-sections, whereas cylindricity is a 3D form control applied to the entire cylindrical surface.',
  },
  {
    id: 17,
    type: 'multi',
    question: 'Select all four form tolerances in GD&T.',
    options: [
      {
        id: 'A',
        label: 'Flatness',
        explanation: 'Flatness is a form tolerance that controls how flat a surface is.',
      },
      {
        id: 'B',
        label: 'Perpendicularity',
        explanation:
          'Perpendicularity is an orientation tolerance (requires a datum at 90°), not a form tolerance.',
      },
      {
        id: 'C',
        label: 'Circularity',
        explanation: 'Circularity is a form tolerance that controls 2D roundness.',
      },
      {
        id: 'D',
        label: 'Straightness',
        explanation: 'Straightness is a form tolerance that controls how straight a line or axis is.',
      },
    ],
    correctIds: ['A', 'C', 'D'],
    correctExplanation:
      'Flatness, Circularity, and Straightness (along with Cylindricity) are form tolerances. Perpendicularity is an orientation tolerance, not a form tolerance.',
  },
  {
    id: 18,
    type: 'multi',
    question: 'Which instruments can be used to collect dimensional measurements during reverse engineering?',
    options: [
      {
        id: 'A',
        label: 'Height gauge',
        explanation: 'A height gauge is used on a surface plate to measure vertical heights and step dimensions.',
      },
      {
        id: 'B',
        label: 'Vernier caliper',
        explanation: 'A vernier caliper measures external, internal, and depth dimensions accurately.',
      },
      {
        id: 'C',
        label: 'Welding machine',
        explanation:
          'A welding machine is a joining/fabrication tool, not a dimensional measurement instrument.',
      },
      {
        id: 'D',
        label: 'Micrometer',
        explanation: 'A micrometer provides high-precision dimensional measurements of shafts, thicknesses, and bores.',
      },
    ],
    correctIds: ['A', 'B', 'D'],
    correctExplanation:
      'Height gauges, vernier calipers, and micrometers are standard metrology instruments for collecting dimensional measurements. A welding machine is used for joining metal, not measuring.',
  },
  {
    id: 19,
    type: 'boolean',
    question: 'Flatness is a form tolerance that does not require a datum reference.',
    options: [
      {
        id: 'True',
        label: 'True',
        explanation:
          'Flatness is a form tolerance that evaluates a surface relative to itself (between two parallel planes), so no datum reference is needed.',
      },
      {
        id: 'False',
        label: 'False',
        explanation:
          'Form tolerances like flatness never use a datum reference — they only control the shape of the feature itself.',
      },
    ],
    correctIds: ['True'],
    correctExplanation:
      'True. Flatness is a form tolerance and never requires a datum reference.',
  },
  {
    id: 20,
    type: 'boolean',
    question: 'Cylindricity controls only one circular cross-section of a cylindrical component.',
    options: [
      {
        id: 'True',
        label: 'True',
        explanation:
          'Controlling only one circular cross-section is circularity, not cylindricity. Cylindricity controls the entire 3D cylindrical surface.',
      },
      {
        id: 'False',
        label: 'False',
        explanation:
          'Cylindricity evaluates the entire 3D cylindrical surface simultaneously (roundness, straightness, and taper), not just a single cross-section.',
      },
    ],
    correctIds: ['False'],
    correctExplanation:
      'False. Cylindricity controls the entire 3D cylindrical surface, whereas circularity controls individual circular cross-sections.',
  },
];

interface AnswerRecord {
  selectedIds: string[];
  submitted: boolean;
  isCorrect: boolean;
}

export const GdtPracticeQuiz: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, AnswerRecord>>({});
  const [showResults, setShowResults] = useState(false);

  const q = GDT_QUIZ_QUESTIONS[currentIndex];
  const record = answers[q.id];
  const selectedIds = record?.selectedIds ?? [];
  const isSubmitted = record?.submitted ?? false;
  const isCorrect = record?.isCorrect ?? false;

  const isSetEqual = (a: string[], b: string[]) => {
    if (a.length !== b.length) return false;
    const setB = new Set(b);
    return a.every((id) => setB.has(id));
  };

  const handleOptionClick = (optionId: string) => {
    if (isSubmitted) return;

    if (q.type === 'multi') {
      const nextSelected = selectedIds.includes(optionId)
        ? selectedIds.filter((id) => id !== optionId)
        : [...selectedIds, optionId];
      setAnswers((prev) => ({
        ...prev,
        [q.id]: { selectedIds: nextSelected, submitted: false, isCorrect: false },
      }));
    } else {
      const correct = isSetEqual([optionId], q.correctIds);
      setAnswers((prev) => ({
        ...prev,
        [q.id]: { selectedIds: [optionId], submitted: true, isCorrect: correct },
      }));
    }
  };

  const handleMultiSubmit = () => {
    if (selectedIds.length === 0 || isSubmitted) return;
    const correct = isSetEqual(selectedIds, q.correctIds);
    setAnswers((prev) => ({
      ...prev,
      [q.id]: { selectedIds, submitted: true, isCorrect: correct },
    }));
  };

  const handleTryAgain = () => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[q.id];
      return next;
    });
  };

  const handleRetryQuiz = () => {
    setAnswers({});
    setCurrentIndex(0);
    setShowResults(false);
  };

  const totalCorrect = GDT_QUIZ_QUESTIONS.filter((item) => answers[item.id]?.isCorrect).length;
  const totalIncorrect = GDT_QUIZ_QUESTIONS.length - totalCorrect;
  const percentage = Math.round((totalCorrect / GDT_QUIZ_QUESTIONS.length) * 100);

  const formatOptionLabels = (ids: string[]) =>
    ids
      .map((id) => {
        const opt = q.options.find((o) => o.id === id);
        return opt ? (q.type === 'boolean' ? opt.label : `${opt.id}. ${opt.label}`) : id;
      })
      .join(', ');

  if (showResults) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-8 shadow-sm max-w-3xl mx-auto">
        <div className="text-center space-y-3 pb-6 border-b border-slate-200">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 text-2xl">
            🎯
          </div>
          <h3 className="text-2xl font-black text-slate-900">GD&amp;T Quiz Results</h3>
          <div className="flex items-center justify-center gap-6 pt-2">
            <div>
              <div className="text-3xl font-black text-blue-600">
                {totalCorrect} / {GDT_QUIZ_QUESTIONS.length}
              </div>
              <div className="text-xs font-mono text-slate-500 uppercase">Total Score</div>
            </div>
            <div className="h-10 w-px bg-slate-200" />
            <div>
              <div className="text-3xl font-black text-slate-900">{percentage}%</div>
              <div className="text-xs font-mono text-slate-500 uppercase">Percentage</div>
            </div>
          </div>
          <div className="flex justify-center gap-4 text-sm pt-2">
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
              ✓ {totalCorrect} Correct
            </span>
            <span className="px-3 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 font-semibold">
              ✗ {totalIncorrect} Incorrect
            </span>
          </div>
          <div className="pt-3">
            <button
              onClick={handleRetryQuiz}
              className="px-6 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 transition"
            >
              Retry Quiz
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="text-sm font-mono font-bold uppercase tracking-wider text-slate-500">
            Question-Wise Review
          </h4>
          {GDT_QUIZ_QUESTIONS.map((item, idx) => {
            const rec = answers[item.id];
            const userIds = rec?.selectedIds ?? [];
            const itemCorrect = rec?.isCorrect ?? false;
            const formatIds = (ids: string[]) =>
              ids.length === 0
                ? 'No answer selected'
                : ids
                    .map((id) => {
                      const opt = item.options.find((o) => o.id === id);
                      return opt ? (item.type === 'boolean' ? opt.label : `${opt.id}. ${opt.label}`) : id;
                    })
                    .join(', ');

            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border ${
                  itemCorrect ? 'border-emerald-200 bg-emerald-50/40' : 'border-red-200 bg-red-50/40'
                } space-y-2`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900">
                    {idx + 1}. {item.question}
                  </p>
                  <span
                    className={`shrink-0 text-xs font-bold px-2 py-0.5 rounded ${
                      itemCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {itemCorrect ? 'Correct' : 'Incorrect'}
                  </span>
                </div>
                <div className="text-xs space-y-1 text-slate-700">
                  <p>
                    <span className="font-semibold">Your Answer:</span> {formatIds(userIds)}
                  </p>
                  <p>
                    <span className="font-semibold text-emerald-700">Correct Answer:</span>{' '}
                    {formatIds(item.correctIds)}
                  </p>
                </div>
                <div className="text-xs text-slate-600 bg-slate-100 rounded-lg p-3 border border-slate-200">
                  {item.correctExplanation}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm max-w-3xl mx-auto">
      {/* Progress Header */}
      <div className="flex flex-wrap justify-between items-center gap-2">
        <span className="text-xs font-mono font-semibold text-slate-600">
          Question {currentIndex + 1} of {GDT_QUIZ_QUESTIONS.length}
        </span>
        <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
          {q.type === 'multi'
            ? 'Multi-Select'
            : q.type === 'boolean'
            ? 'True / False'
            : 'Single-Select'}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-600 transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / GDT_QUIZ_QUESTIONS.length) * 100}%` }}
        />
      </div>

      {/* Question */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5">
        <p className="text-base font-bold text-slate-900 leading-snug">
          {q.id}. {q.question}
        </p>
        {q.type === 'multi' && !isSubmitted && (
          <p className="text-xs text-slate-500 mt-1.5">Select all applicable answers, then click Submit Answer.</p>
        )}
      </div>

      {/* Options */}
      <div className={q.type === 'boolean' ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'space-y-2.5'}>
        {q.options.map((opt) => {
          const isSelected = selectedIds.includes(opt.id);
          const isOptionCorrect = q.correctIds.includes(opt.id);

          let cardStyle = 'bg-white border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 text-slate-800';
          if (isSubmitted) {
            if (isOptionCorrect) {
              cardStyle = 'bg-emerald-50 border-emerald-400 text-emerald-900';
            } else if (isSelected && !isOptionCorrect) {
              cardStyle = 'bg-red-50 border-red-400 text-red-900';
            } else {
              cardStyle = 'bg-slate-50 border-slate-200 text-slate-500';
            }
          } else if (isSelected) {
            cardStyle = 'bg-blue-50 border-blue-500 text-blue-900 ring-1 ring-blue-500';
          }

          return (
            <div key={opt.id} className="space-y-2">
              <button
                type="button"
                disabled={isSubmitted}
                onClick={() => handleOptionClick(opt.id)}
                className={`w-full text-left px-4 py-3 rounded-xl border font-medium text-sm transition-all flex items-center justify-between gap-3 ${cardStyle} ${
                  isSubmitted ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                <span className="flex items-center gap-3">
                  {q.type !== 'boolean' && (
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-mono font-bold shrink-0 ${
                        isSubmitted && isOptionCorrect
                          ? 'bg-emerald-600 text-white'
                          : isSubmitted && isSelected && !isOptionCorrect
                          ? 'bg-red-600 text-white'
                          : isSelected
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {opt.id}
                    </span>
                  )}
                  <span>{opt.label}</span>
                </span>
                {isSubmitted && isOptionCorrect && (
                  <span className="text-emerald-600 font-bold text-sm shrink-0">✓</span>
                )}
                {isSubmitted && isSelected && !isOptionCorrect && (
                  <span className="text-red-600 font-bold text-sm shrink-0">✗</span>
                )}
              </button>

              {/* Immediate per-option feedback for single/boolean wrong selection */}
              {isSubmitted && q.type !== 'multi' && isSelected && !isCorrect && (
                <div className="ml-2 p-4 rounded-xl bg-slate-100 border border-slate-200 space-y-2.5 transition-all">
                  <div className="text-sm font-bold text-red-600 flex items-center gap-1.5">
                    <span>❌</span> Incorrect Answer
                  </div>
                  <div className="text-xs text-slate-700 space-y-1">
                    <p className="font-bold text-slate-900">Why is this wrong?</p>
                    <p className="leading-relaxed">{opt.explanation}</p>
                  </div>
                  <div className="text-xs text-slate-800 pt-1 border-t border-slate-200 space-y-1">
                    <p>
                      <span className="font-bold text-emerald-700">Correct Answer:</span>{' '}
                      {formatOptionLabels(q.correctIds)}
                    </p>
                    <p className="text-slate-600 leading-relaxed">{q.correctExplanation}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Multi-select Submit Button */}
      {q.type === 'multi' && !isSubmitted && (
        <button
          type="button"
          onClick={handleMultiSubmit}
          disabled={selectedIds.length === 0}
          className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          Submit Answer
        </button>
      )}

      {/* Multi-select Incorrect Feedback Panel */}
      {isSubmitted && q.type === 'multi' && !isCorrect && (
        <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 space-y-3 transition-all">
          <div className="text-sm font-bold text-red-600 flex items-center gap-1.5">
            <span>❌</span> Incorrect Answer
          </div>
          <div className="text-xs text-slate-700 space-y-2">
            <p className="font-bold text-slate-900">Option Breakdown:</p>
            {q.options.map((opt) => {
              const wasSelected = selectedIds.includes(opt.id);
              const shouldBeSelected = q.correctIds.includes(opt.id);
              if (!wasSelected && !shouldBeSelected) return null;
              return (
                <div key={opt.id} className="leading-relaxed">
                  <span className="font-semibold">
                    {opt.id}. {opt.label}:
                  </span>{' '}
                  {shouldBeSelected && wasSelected && (
                    <span className="text-emerald-700 font-semibold">(Correctly selected) </span>
                  )}
                  {shouldBeSelected && !wasSelected && (
                    <span className="text-amber-700 font-semibold">(Missed) </span>
                  )}
                  {!shouldBeSelected && wasSelected && (
                    <span className="text-red-700 font-semibold">(Incorrectly selected) </span>
                  )}
                  {opt.explanation}
                </div>
              );
            })}
          </div>
          <div className="text-xs text-slate-800 pt-2 border-t border-slate-200">
            <span className="font-bold text-emerald-700">Complete Correct Set:</span>{' '}
            {formatOptionLabels(q.correctIds)}
          </div>
        </div>
      )}

      {/* Correct Answer Feedback Panel (All question types) */}
      {isSubmitted && isCorrect && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5 transition-all">
          <div className="text-sm font-bold text-emerald-700 flex items-center gap-1.5">
            <span>✓</span> Correct Answer!
          </div>
          <p className="text-xs text-emerald-900 font-medium">
            Good job! You understood the concept.
          </p>
          <p className="text-xs text-slate-700 leading-relaxed">{q.correctExplanation}</p>
        </div>
      )}

      {/* Navigation & Try Again */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          disabled={currentIndex === 0}
          className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold text-sm hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          ← Previous
        </button>

        <div className="flex items-center gap-2">
          {isSubmitted && (
            <button
              type="button"
              onClick={handleTryAgain}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-semibold text-sm hover:bg-slate-100 transition"
            >
              Try Again
            </button>
          )}

          {currentIndex + 1 < GDT_QUIZ_QUESTIONS.length ? (
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => i + 1)}
              className="px-5 py-2 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 transition"
            >
              Next →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowResults(true)}
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 transition"
            >
              See Results →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
