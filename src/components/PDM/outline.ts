/* Structure of the LASAK Edu "Product Data Management (PDM)" book: 3 parts, 13 chapters. */

export interface Sub {
  id: string; // '2.5'
  title: string;
}
export interface Chapter {
  id: string;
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
    title: 'Introduction to PDM',
    chapters: [
      {
        id: 'ch1',
        num: 1,
        title: 'Introduction to Product Data Management',
        subs: [
          { id: '1.1', title: 'What is Product Data?' },
          { id: '1.2', title: 'Types of Product Data' },
          { id: '1.3', title: 'What is Product Data Management (PDM)?' },
          { id: '1.4', title: 'Basic Difference Between PDM and PLM' },
        ],
      },
      {
        id: 'ch2',
        num: 2,
        title: 'Basic Concepts and Terminologies of PDM',
        subs: [
          { id: '2.1', title: 'Data Vault' },
          { id: '2.2', title: 'Computer-Aided Design (CAD) and PDM' },
          { id: '2.3', title: 'Check-In and Check-Out' },
          { id: '2.4', title: 'Version and Revision Control' },
          { id: '2.5', title: 'Metadata and Part Numbering' },
          { id: '2.6', title: 'Bill of Materials (BOM)' },
          { id: '2.7', title: 'Product Structure and Where-Used' },
          { id: '2.8', title: 'Lifecycle States' },
          { id: '2.9', title: 'Workflow Management' },
          { id: '2.10', title: 'Engineering Change Request and Order' },
          { id: '2.11', title: 'Access Control' },
        ],
      },
    ],
  },
  {
    id: 'p2',
    num: 2,
    title: 'Why Do Industries Need PDM?',
    chapters: [
      {
        id: 'ch3',
        num: 3,
        title: 'Why is PDM Required?',
        subs: [
          { id: '3.1', title: 'Introduction' },
          { id: '3.2', title: 'Reason 1: To Manage Engineering Files' },
          { id: '3.3', title: 'Reason 2: To Avoid Design Errors' },
          { id: '3.4', title: 'Reason 3: To Stop Files Being Overwritten' },
          { id: '3.5', title: 'Reason 4: To Save Design Time' },
          { id: '3.6', title: 'Reason 5: To Maintain Product Quality' },
          { id: '3.7', title: 'Reason 6: To Manage Design Changes' },
          { id: '3.8', title: 'Reason 7: To Support Team Collaboration' },
          { id: '3.9', title: 'Signs that a Company Needs PDM' },
          { id: '3.10', title: 'Is PDM Needed in a Small Company?' },
        ],
      },
      {
        id: 'ch4',
        num: 4,
        title: 'Benefits of PDM',
        subs: [
          { id: '4.1', title: 'Single Source of Data' },
          { id: '4.2', title: 'Better Teamwork' },
          { id: '4.3', title: 'Design Reuse' },
          { id: '4.4', title: 'Reduced Errors and Cost' },
          { id: '4.5', title: 'Traceability' },
          { id: '4.6', title: 'Data Security' },
          { id: '4.7', title: 'Benefits for Each Department' },
          { id: '4.8', title: 'Measuring the Benefits' },
        ],
      },
      {
        id: 'ch5',
        num: 5,
        title: 'Advantages and Disadvantages of PDM',
        subs: [
          { id: '5.1', title: 'Advantages and Disadvantages of PDM' },
        ],
      },
      {
        id: 'ch6',
        num: 6,
        title: 'Implementing PDM in a Company',
        subs: [
          { id: '6.1', title: 'Step 1 – Study the Present Process' },
          { id: '6.2', title: 'Step 2 – Define Requirements' },
          { id: '6.3', title: 'Step 3 – Select the Software' },
          { id: '6.4', title: 'Step 4 – Set the Rules' },
          { id: '6.5', title: 'Step 5 – Clean and Migrate Data' },
          { id: '6.6', title: 'Step 6 – Pilot and Training' },
          { id: '6.7', title: 'Step 7 – Go Live and Improve' },
          { id: '6.8', title: 'Common Implementation Mistakes' },
        ],
      },
      {
        id: 'ch7',
        num: 7,
        title: 'PDM Integration and Data Security',
        subs: [
          { id: '7.1', title: 'PDM and ERP' },
          { id: '7.2', title: 'PDM with CAM and CAE' },
          { id: '7.3', title: 'User Roles and Permissions' },
          { id: '7.4', title: 'Protecting Product Data' },
          { id: '7.5', title: 'Cloud and On-Premises PDM' },
        ],
      },
    ],
  },
  {
    id: 'p3',
    num: 3,
    title: 'PDM Across the Product Lifecycle',
    chapters: [
      {
        id: 'ch8',
        num: 8,
        title: 'Product Data in Different Stages',
        subs: [
          { id: '8.1', title: 'Stage 1 – Idea and Concept Development' },
          { id: '8.2', title: 'Stage 2 – Product Design' },
          { id: '8.3', title: 'Stage 3 – Development and Testing' },
          { id: '8.4', title: 'Stage 4 – Manufacturing and Production' },
          { id: '8.5', title: 'Stage 5 – Sales, Service and Maintenance' },
          { id: '8.6', title: 'Stage 6 – End-of-Life' },
          { id: '8.7', title: 'Data Flow Summary' },
        ],
      },
      {
        id: 'ch9',
        num: 9,
        title: 'Product Design and Engineering in PDM',
        subs: [
          { id: '9.1', title: 'Design Requirements' },
          { id: '9.2', title: '2D Drawing and 3D Modelling' },
          { id: '9.3', title: 'Design Validation' },
          { id: '9.4', title: 'Design Review and Release' },
        ],
      },
      {
        id: 'ch10',
        num: 10,
        title: 'Industrial Case Studies',
        subs: [
          { id: '10.1', title: 'Case Study 1 – Automotive Fixture Company' },
          { id: '10.2', title: 'Case Study 2 – Pump Manufacturer' },
          { id: '10.3', title: 'Case Study 3 – CNC Machine Service' },
          { id: '10.4', title: 'Case Study 4 – Aerospace Bracket' },
        ],
      },
      {
        id: 'ch11',
        num: 11,
        title: 'Practical Exercise – Releasing a Pump Shaft',
        subs: [
          { id: '11.1', title: 'Task' },
          { id: '11.2', title: 'Record of the Exercise' },
          { id: '11.3', title: 'Think About It' },
        ],
      },
      {
        id: 'ch12',
        num: 12,
        title: 'Careers and the Future of PDM',
        subs: [
          { id: '12.1', title: 'Job Roles' },
          { id: '12.2', title: 'Skills to Learn' },
          { id: '12.3', title: 'Developing Trends' },
        ],
      },
      {
        id: 'ch13',
        num: 13,
        title: 'Review Questions and Glossary',
        subs: [
          { id: '13.1', title: 'Short Questions' },
          { id: '13.2', title: 'Long Questions' },
          { id: '13.3', title: 'Answers to Short Questions' },
          { id: '13.4', title: 'Glossary' },
        ],
      },
    ],
  },
];

export const CHAPTERS = PARTS.flatMap((p) => p.chapters);
export const ALL_SUBS = CHAPTERS.flatMap((c) => c.subs.map((s) => ({ ...s, chapter: c, part: PARTS.find((p) => p.chapters.includes(c))! })));

export const BASE = '/topics/pdm';
export const subPath = (id: string) => `${BASE}/${id.replace('.', '-')}`;
export const idFromPath = (pathname: string) => {
  const m = pathname.match(/^\/topics\/pdm\/(\d+)-(\d+)/);
  let id = m ? `${m[1]}.${m[2]}` : null;
  // 5.2 and 5.3 were merged into 5.1 (advantages and disadvantages on one page)
  if (id === '5.2' || id === '5.3') id = '5.1';
  return id && ALL_SUBS.some((s) => s.id === id) ? id : null;
};
