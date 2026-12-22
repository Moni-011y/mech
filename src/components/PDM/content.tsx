import { Fragment, lazy, Suspense, type ReactNode } from 'react';
import { BookOpen, Factory, Lightbulb } from 'lucide-react';
import { Def, Example, Key, List, P, Steps, Table } from '../PLM/ui';

/* Lesson text of the LASAK Edu "Product Data Management (PDM)" book, kept as simple data blocks.
   `film` blocks embed the cinematic shaft-release film at the step that explains the lesson. */

const PdmFilm = lazy(() => import('./PdmFilm'));

type Block =
  | { p: string }
  | { def: string; term?: string }
  | { key: string; label?: string }
  | { ex: string; title?: string; tone?: 'factory' | 'idea' | 'book' }
  | { list: string[]; cols?: 1 | 2 | 3 }
  | { steps: string[] }
  | { h: string }
  | { table: string[][]; note?: string }
  | { film: number };

export interface Lesson {
  blocks: Block[];
  takeaway: string;
}

/** **bold** inside lesson strings */
function md(s: string): ReactNode {
  const parts = s.split(/\*\*(.+?)\*\*/g);
  return parts.map((x, i) => (i % 2 ? <b key={i}>{x}</b> : <Fragment key={i}>{x}</Fragment>));
}

const ICON = { factory: Factory, idea: Lightbulb, book: BookOpen };

export function renderBlocks(blocks: Block[]) {
  return blocks.map((b, i) => {
    if ('p' in b) return <P key={i}>{md(b.p)}</P>;
    if ('def' in b) return <Def key={i} term={b.term}>{md(b.def)}</Def>;
    if ('key' in b) return <Key key={i} label={b.label}>{md(b.key)}</Key>;
    if ('ex' in b)
      return (
        <Example key={i} title={b.title ?? 'Industrial example'} icon={ICON[b.tone ?? 'factory']}>
          <P>{md(b.ex)}</P>
        </Example>
      );
    if ('list' in b) return <List key={i} cols={b.cols} items={b.list.map(md)} />;
    if ('steps' in b) return <Steps key={i} items={b.steps.map(md)} />;
    if ('h' in b)
      return (
        <h3 key={i} className="pt-1 text-[17px] font-black text-[#0b2545]">
          {b.h}
        </h3>
      );
    if ('table' in b) return <Table key={i} head={b.table[0]} rows={b.table.slice(1).map((r) => r.map(md))} note={b.note ? md(b.note) : undefined} />;
    return (
      <Suspense
        key={i}
        fallback={<div className="grid aspect-video w-full place-items-center rounded-2xl bg-[#05070b] font-mono text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Loading 3D film…</div>}
      >
        <PdmFilm startRow={b.film} />
      </Suspense>
    );
  });
}

/* film steps: 0 scattered files · 1 vault · 2 check-out · 3 review · 4 Rev A released · 5 ECR · 6 where-used · 7 ECO Rev B · 8 departments */

export const LESSONS: Record<string, Lesson> = {
  '1.1': {
    blocks: [
      { def: 'Product data is all the information needed to **design, manufacture, inspect, and maintain** a product. A product can be simple or complex, and the amount of data grows with its complexity.' },
      { h: 'Examples of product data' },
      {
        table: [
          ['Product', 'Product data'],
          ['Automobile', '3D models of the body and engine, assembly drawings, wiring diagrams, and thousands of part records.'],
          ['Water pump', 'Impeller model, shaft drawing, casing material specification, and Bill of Materials.'],
          ['Smartphone', 'Electronic circuit layouts, mechanical housing models, and software version records.'],
          ['CNC machine', 'Mechanical drawings, electrical schematics, control system files, and maintenance manuals.'],
        ],
      },
      { h: 'Why is product data important?' },
      { p: 'Every activity in a factory depends on product data. A machinist needs a drawing, a buyer needs a BOM, an inspector needs tolerances, and a service technician needs the part number of a spare. If the data is wrong, the physical work based on it will also be wrong.' },
      { ex: 'A supplier receives an old drawing of a flange with four holes, while the current design has six. The supplier makes 500 flanges, and none of them fits the mating part. The machines and workers performed correctly; the information given to them was wrong.', title: 'Real-time example' },
      { h: 'Characteristics of good product data' },
      {
        table: [
          ['Characteristic', 'Meaning', 'Example'],
          ['Accurate', 'Values are correct', 'Shaft diameter matches the design'],
          ['Complete', 'Nothing essential is missing', 'Material and tolerance are both stated'],
          ['Current', 'Latest approved information', 'Rev C is used, not Rev A'],
          ['Consistent', 'Same value everywhere', 'Drawing and BOM show the same material'],
          ['Traceable', 'History is known', 'Who changed it, when, and why'],
          ['Secure', 'Only authorized access', 'Supplier sees only its own parts'],
        ],
      },
    ],
    takeaway: 'Product data is the information behind every physical part. If the data is wrong, the part will be wrong too.',
  },
  '1.2': {
    blocks: [
      {
        table: [
          ['Type of data', 'Examples'],
          ['Design data', '2D drawings, 3D CAD models, assemblies'],
          ['Technical data', 'Specifications, calculations, datasheets'],
          ['Manufacturing data', 'BOM, CNC programs, process sheets'],
          ['Quality data', 'Inspection plans and test reports'],
          ['Descriptive data (metadata)', 'Part number, name, material, revision, owner, status'],
        ],
      },
      { key: 'Metadata is "data about data". It allows an engineer to find a file without opening it.' },
    ],
    takeaway: 'Product data includes design, technical, manufacturing, quality and descriptive data (metadata).',
  },
  '1.3': {
    blocks: [
      { def: 'PDM stands for **Product Data Management**. PDM is a systematic method, supported by software, used to store, organize, control, and share engineering product data.' },
      { key: 'In simple words: PDM is a system that makes sure **the right people get the right version of product data at the right time**.', label: 'In simple words' },
      { p: 'It mainly supports:' },
      { list: ['Design Department', 'Engineering Department', 'Manufacturing Department', 'Quality Department', 'Purchase Department'], cols: 2 },
      { ex: 'A design team is creating a new car door. Several engineers work on the panel, hinge, lock, and window mechanism. If each engineer saves files on a personal computer, one may design the hinge to fit an old version of the panel. With PDM, all files are kept in one controlled location, so every engineer works with the correct version.', title: 'Industrial example: automobile manufacturing' },
      { film: 1 },
      { h: 'History of Product Data Management' },
      { p: 'In early manufacturing, drawings were made by hand and stored as paper copies in a drawing office. A register recorded drawing numbers and revisions, and a clerk issued copies to the shop floor.' },
      { p: 'When CAD became common, drawings turned into computer files. Files were easy to copy, so many uncontrolled copies appeared. PDM systems were developed to control these electronic files. Later, PDM became a foundation of the wider PLM approach.' },
      { h: 'Manual data management and PDM' },
      {
        table: [
          ['Point', 'Manual method', 'PDM method'],
          ['Storage', 'Personal computers and shared folders', 'Central vault'],
          ['File naming', 'Chosen by each user', 'Automatic numbering rules'],
          ['Editing', 'Anyone can overwrite', 'Check-out locks the file'],
          ['Approval', 'Email or signature on paper', 'Electronic workflow'],
          ['History', 'Often unavailable', 'Recorded automatically'],
          ['Searching', 'Open folders one by one', 'Search by properties'],
        ],
      },
    ],
    takeaway: 'PDM makes sure the right people get the right version of product data at the right time.',
  },
  '1.4': {
    blocks: [
      {
        table: [
          ['PDM', 'PLM'],
          ['Manages engineering product data.', 'Manages the whole product lifecycle.'],
          ['Focuses on files, BOMs, and revisions.', 'Covers people, processes, data, and technology.'],
          ['Used mainly by design and engineering teams.', 'Used across many departments, suppliers, and service teams.'],
          ['Example: Controlling drawings of a gearbox.', 'Example: Managing the gearbox from idea to disposal.'],
        ],
      },
      { key: 'PDM is usually a core part of PLM. **PDM controls the data; PLM manages the complete product journey.**' },
    ],
    takeaway: 'PDM controls engineering data; PLM manages the complete product journey and uses PDM at its core.',
  },
  '2.1': {
    blocks: [
      { def: 'A data vault is the secure central storage area of a PDM system. It holds the files, while a database records information about them.' },
      { ex: 'An engineer saves a shaft drawing in the vault. The system records who created it, when it was changed, and its current revision.', title: 'Example' },
      { film: 1 },
      { h: 'Parts of a PDM system' },
      {
        table: [
          ['Part', 'Function'],
          ['Vault', 'Stores the physical files'],
          ['Database', 'Stores properties, relationships, and history'],
          ['Server', 'Runs the system and serves users'],
          ['Client software', 'The screen used by engineers'],
          ['CAD integration', 'Allows check-in and check-out inside CAD'],
          ['Web viewer', 'Lets non-CAD users view drawings'],
        ],
      },
      { p: "When a user searches for a part, the system first looks in the database. It then fetches the matching file from the vault and places a local copy in the user's working folder." },
    ],
    takeaway: 'The vault stores the files; the database stores what is known about them.',
  },
  '2.2': {
    blocks: [
      { def: 'CAD software is used to create 2D drawings and 3D models. PDM manages the files that CAD software creates.' },
      { h: 'Examples of CAD software' },
      { list: ['SolidWorks', 'CATIA', 'Siemens NX', 'AutoCAD', 'PTC Creo'], cols: 3 },
      { h: 'Examples of PDM software' },
      { list: ['SOLIDWORKS PDM', 'Autodesk Vault', 'PTC Windchill PDMLink', 'Siemens Teamcenter (a PLM system with PDM functions)'], cols: 2 },
    ],
    takeaway: 'CAD creates the files; PDM manages them.',
  },
  '2.3': {
    blocks: [
      { def: '**Check-out** locks a file so that only one user can edit it. **Check-in** saves the changes back to the vault and releases the lock.' },
      { ex: 'Engineer A checks out a connecting rod model. Engineer B can view it but cannot change it until Engineer A checks it in.', title: 'Example' },
      { film: 2 },
      { h: 'Step-by-step: editing a released part' },
      { steps: ['Search for the part and check where it is used.', 'Start the change process so that a new revision can be created.', 'Check out the file and edit it in CAD.', 'Check in the file with a comment describing the change.', 'Submit it for review and release.'] },
      { key: 'A useful check-in comment says what changed and why, for example "Increased keyway width to 8 mm to suit new coupling". A comment such as "updated" gives no help to the next engineer.', label: 'Good practice' },
    ],
    takeaway: 'Check-out locks a file for one editor; check-in saves it back and releases the lock.',
  },
  '2.4': {
    blocks: [
      { def: 'A **version** is saved each time a file is checked in. A **revision** is a formally approved and released change.' },
      {
        table: [
          ['Revision', 'Description'],
          ['Rev A', 'Initial drawing'],
          ['Rev B', 'Hole diameter changed'],
          ['Rev C', 'Material specification updated'],
        ],
      },
      { film: 7 },
      { key: 'Revision control helps prevent the use of outdated drawings.' },
    ],
    takeaway: 'Every check-in makes a version; only an approved, released change makes a new revision.',
  },
  '2.5': {
    blocks: [
      { def: 'Every item is given a unique part number and descriptive properties.' },
      {
        table: [
          ['Property', 'Value'],
          ['Part number', 'PMP-SH-001'],
          ['Description', 'Pump shaft'],
          ['Material', 'Stainless Steel 304'],
          ['Revision', 'B'],
          ['Status', 'Released'],
        ],
      },
      { h: 'File references and relationships' },
      { p: 'CAD files depend on one another. An assembly file refers to its part files, and a drawing refers to the model it shows. PDM records these links.' },
      { ex: 'If an engineer renames a part file in Windows Explorer, the assembly may no longer find it. When the rename is done inside PDM, the system updates the references.', title: 'Example' },
      { h: 'Part numbering methods' },
      {
        table: [
          ['Method', 'Description', 'Example'],
          ['Significant', 'The number carries meaning', 'PMP-SH-001 for pump shaft'],
          ['Non-significant', 'A simple running number', '100457'],
          ['Semi-significant', 'Short class code and running number', 'SH-100457'],
        ],
      },
      { p: 'Significant numbers are easy to read but become difficult to maintain as product families grow. Non-significant numbers are simple, and the meaning is stored in metadata.' },
    ],
    takeaway: 'A unique part number plus good metadata lets anyone find and identify an item without opening its file.',
  },
  '2.6': {
    blocks: [
      { def: 'A BOM is a structured list of all materials, components, subassemblies, and quantities required to make a product. PDM can create a BOM from the CAD assembly.' },
      { h: 'Example: water pump BOM' },
      {
        table: [
          ['Component', 'Quantity'],
          ['Pump casing', '1'],
          ['Impeller', '1'],
          ['Shaft', '1'],
          ['Bearing', '2'],
          ['Mechanical seal', '1'],
          ['Fasteners', '8'],
        ],
      },
      { h: 'Engineering BOM and Manufacturing BOM' },
      { p: 'The **Engineering BOM (EBOM)** shows the product as designed. The **Manufacturing BOM (MBOM)** shows it as it will be built, including items such as adhesive, lubricant, or packaging.' },
      {
        table: [
          ['Level', 'Item', 'Quantity', 'Make or buy'],
          ['0', 'Water pump assembly', '1', 'Make'],
          ['1', 'Casing', '1', 'Make'],
          ['1', 'Rotor subassembly', '1', 'Make'],
          ['2', 'Impeller', '1', 'Make'],
          ['2', 'Shaft', '1', 'Make'],
          ['2', 'Bearing', '2', 'Buy'],
          ['1', 'Mechanical seal', '1', 'Buy'],
          ['1', 'Fasteners', '8', 'Buy'],
        ],
      },
      { p: 'Levels show parent and child relationships. The impeller and shaft belong to the rotor subassembly, which belongs to the pump.' },
    ],
    takeaway: 'The BOM lists every part and quantity; the EBOM shows the design, the MBOM shows how it is built.',
  },
  '2.7': {
    blocks: [
      { def: 'Product structure shows how parts and subassemblies make up a product. A **where-used** search shows every assembly that contains a particular part.' },
      { ex: 'Before changing an M10 bracket bolt, an engineer checks which machines use it, so that no other design is affected by mistake.', title: 'Example' },
      { film: 6 },
    ],
    takeaway: 'Always run a where-used search before changing a part, so no other design is affected by mistake.',
  },
  '2.8': {
    blocks: [
      { def: 'Each file has a status that shows whether it can be used.' },
      {
        table: [
          ['State', 'Meaning'],
          ['Work in Progress', 'Being designed or edited'],
          ['In Review', 'Waiting for approval'],
          ['Released', 'Approved for use in production'],
          ['Obsolete', 'No longer to be used'],
        ],
      },
      { film: 3 },
    ],
    takeaway: 'Lifecycle states tell everyone whether data is being worked on, waiting for approval, released or obsolete.',
  },
  '2.9': {
    blocks: [
      { def: 'A workflow controls the sequence of activities needed to move data from one state to another.' },
      { h: 'Example: drawing approval workflow' },
      { steps: ['**Design Engineer:** creates the drawing and submits it.', '**Design Manager:** reviews technical details.', '**Quality Department:** checks the drawing and specifications.', '**Approved Drawing:** released for production.'] },
      { film: 3 },
    ],
    takeaway: 'A workflow moves data through its states in a fixed, approved sequence.',
  },
  '2.10': {
    blocks: [
      { def: 'An **Engineering Change Request (ECR)** asks for a change and starts its evaluation. An **Engineering Change Order (ECO)** authorizes an approved change.' },
      { ex: 'A machine bracket bends during operation. An ECR requests an increase in thickness from 5 mm to 8 mm. After review, an ECO authorizes the change and the drawing is revised.', title: 'Example' },
      { film: 5 },
      { h: 'Variants and configurations' },
      { p: 'Many companies sell variants of one basic product. PDM can manage them as configurations so that common parts are not duplicated.' },
      {
        table: [
          ['Pump model', 'Impeller diameter', 'Casing material'],
          ['P-100', '100 mm', 'Cast iron'],
          ['P-125', '125 mm', 'Cast iron'],
          ['P-125S', '125 mm', 'Stainless steel'],
        ],
      },
      { h: 'Neutral and viewing file formats' },
      {
        table: [
          ['Format', 'Common use'],
          ['STEP', 'Exchanging 3D models between CAD systems'],
          ['IGES', 'Older surface and geometry exchange'],
          ['STL', '3D printing'],
          ['DXF', 'Laser cutting profiles'],
          ['PDF', 'Viewing and printing drawings'],
        ],
      },
      { p: 'A PDM system can be set to create a PDF or STEP file automatically when a design is released, so that the shared copy matches the approved revision.' },
      { h: 'Summary of key terms' },
      {
        table: [
          ['Term', 'Short meaning'],
          ['Vault', 'Controlled file storage'],
          ['Check-out', 'Lock a file for editing'],
          ['Check-in', 'Save it back to the vault'],
          ['Revision', 'Approved, released change'],
          ['Metadata', 'Properties that describe a file'],
          ['BOM', 'List of parts and quantities'],
          ['Where-used', 'Assemblies that contain a part'],
          ['Workflow', 'Sequence of approval steps'],
        ],
      },
    ],
    takeaway: 'An ECR asks for a change; an ECO authorizes it.',
  },
  '2.11': {
    blocks: [
      { def: 'Access control decides who can view, edit, approve, or delete data.' },
      {
        table: [
          ['User', 'Typical permission'],
          ['Design Engineer', 'Create and edit designs'],
          ['Manager', 'Review and approve'],
          ['Production', 'View released drawings only'],
          ['Supplier', 'View selected files only'],
        ],
      },
      { film: 2 },
    ],
    takeaway: 'Each user gets only the access their job needs.',
  },
  '3.1': {
    blocks: [
      { p: 'Modern manufacturing companies handle thousands of engineering files. Managing them manually causes problems such as:' },
      { list: ['Incorrect drawings being used in production.', 'Files being overwritten or lost.', 'Duplicate parts and repeated design work.', 'Time wasted searching for information.', 'Difficulty tracking changes.'] },
      { film: 0 },
    ],
    takeaway: 'Thousands of files cannot be managed safely by hand.',
  },
  '3.2': {
    blocks: [
      { ex: 'A company making automotive fixtures has 100 fixture drawings spread across personal computers and shared folders. PDM brings them into one controlled vault where they can be searched.' },
      { h: 'What went wrong and how PDM helps' },
      {
        table: [
          ['Cause', 'Effect', 'PDM control'],
          ['Old drawing on the shop floor', 'Wrong parts', 'Only released revisions are visible'],
          ['Drawing and model differ', 'Assembly problems', 'Linked files are reviewed together'],
          ['Unapproved change', 'Quality failure', 'Workflow requires approval'],
          ['Duplicate part numbers', 'Wrong purchase', 'Numbers are generated by the system'],
        ],
      },
    ],
    takeaway: 'One controlled, searchable vault replaces files scattered across computers.',
  },
  '3.3': {
    blocks: [{ ex: 'A shaft drawing is changed from 30 mm to 32 mm diameter. If production still uses the old drawing, wrong parts are made. PDM shows the latest released revision and marks the old one as superseded.' }, { film: 7 }],
    takeaway: 'PDM shows only the latest released revision and marks the old one as superseded.',
  },
  '3.4': {
    blocks: [{ ex: "Two engineers edit the same assembly in a shared folder, and the second save erases the first engineer's work. Check-in and check-out prevent this." }, { film: 2 }],
    takeaway: 'Check-out locking stops one engineer from overwriting another.',
  },
  '3.5': {
    blocks: [
      {
        table: [
          ['Activity', 'Without PDM', 'With PDM'],
          ['Finding a drawing', '30 minutes', '2 minutes'],
          ['Confirming the latest revision', '20 minutes', '1 minute'],
          ['Preparing a BOM', '4 hours', '30 minutes'],
          ['Routing an approval', '3 days', '1 day'],
        ],
        note: 'Illustrative figures for educational understanding, not measured industry benchmarks.',
      },
      { h: 'Calculation example' },
      { p: 'Suppose 10 engineers each spend 30 minutes a day searching for files. That is 5 hours a day. If a PDM system reduces the time to 10 minutes each, the total becomes about 1.7 hours, saving about 3.3 hours of engineering time every day. These are assumed figures to show the method of estimation.' },
    ],
    takeaway: 'Less time searching and checking means more time engineering.',
  },
  '3.6': {
    blocks: [{ p: 'Correct dimensions, materials, surface finish, heat treatment, and tolerances help production and quality teams work to the same approved requirements.' }],
    takeaway: 'Everyone works to the same approved requirements.',
  },
  '3.7': {
    blocks: [{ ex: 'A customer asks for new mounting holes in a machine base. The change is reviewed, the drawing is revised and approved, and the change history is kept.' }, { film: 5 }],
    takeaway: 'Every change is reviewed, approved and recorded.',
  },
  '3.8': {
    blocks: [{ ex: 'A design team in India and a manufacturing plant in Germany can use the same released data, with access permissions.' }, { film: 8 }],
    takeaway: 'Teams in different places work from the same released data.',
  },
  '3.9': {
    blocks: [
      {
        list: [
          'File names such as "shaft_final_new2" are common.',
          'Engineers ask one another which drawing is the latest.',
          'The same part is designed more than once.',
          'Data is lost when an employee leaves or a computer fails.',
          'Approval records cannot be found during an audit.',
        ],
      },
      { film: 0 },
    ],
    takeaway: 'Confusing file names, repeated parts and lost approvals are signs a company needs PDM.',
  },
  '3.10': {
    blocks: [{ p: 'A small company with one designer and a few simple products may manage with well-organized folders, naming rules, and regular backups. PDM becomes more valuable as the number of designers, parts, revisions, and suppliers increases.' }],
    takeaway: 'PDM pays off more as designers, parts, revisions and suppliers grow.',
  },
  '4.1': { blocks: [{ p: 'Engineers get the controlled drawing from one place.' }, { key: 'Saves time and reduces confusion.', label: 'Benefit' }, { film: 1 }], takeaway: 'One place for every controlled drawing.' },
  '4.2': { blocks: [{ p: 'Several designers can work on one assembly without overwriting each other.' }, { key: 'Improves coordination.', label: 'Benefit' }], takeaway: 'Designers share one assembly safely.' },
  '4.3': { blocks: [{ p: 'An existing mounting bracket can be found and used again in a new machine.' }, { key: 'Reduces development time and part count.', label: 'Benefit' }], takeaway: 'Find and reuse instead of redesigning.' },
  '4.4': { blocks: [{ p: 'Production uses released drawings only.' }, { key: 'Less rework and material wastage.', label: 'Benefit' }], takeaway: 'Released drawings only means less rework.' },
  '4.5': {
    blocks: [{ p: 'The company can see who changed a file, when, and why.' }, { key: 'Supports audits and quality investigations. PDM alone does not guarantee regulatory compliance.', label: 'Benefit' }],
    takeaway: 'Who changed what, when and why is always known.',
  },
  '4.6': { blocks: [{ p: 'Permissions and backups protect engineering designs.' }, { key: 'Lowers the risk of loss and unauthorized access.', label: 'Benefit' }], takeaway: 'Permissions and backups protect designs.' },
  '4.7': {
    blocks: [
      {
        table: [
          ['Department', 'Benefit'],
          ['Design', 'Finds and reuses existing designs'],
          ['Manufacturing', 'Receives released drawings and BOMs'],
          ['Purchase', 'Orders the correct material and quantity'],
          ['Quality', 'Checks against the current specification'],
          ['Service', 'Identifies the correct spare part'],
          ['Management', 'Sees the status of design work'],
        ],
      },
      { film: 8 },
    ],
    takeaway: 'Every department benefits from the same correct data.',
  },
  '4.8': {
    blocks: [
      { p: 'A company should record its present performance before using PDM and compare it later.' },
      {
        table: [
          ['Measure', 'How to calculate it'],
          ['Search time', 'Average minutes to find an approved drawing'],
          ['Change cycle time', 'Days from ECR to released revision'],
          ['Rework due to old data', 'Number of cases per month'],
          ['Part reuse', 'Reused parts divided by total parts in a new design'],
        ],
      },
      { ex: 'A new machine design has 200 parts, of which 80 already exist. The part reuse is 80 divided by 200, which is **40%**.', title: 'Example' },
    ],
    takeaway: 'Measure before and after, so the benefit of PDM can be shown.',
  },
  '5.1': {
    blocks: [{ list: ['Centralized and searchable engineering data.', 'Controlled revisions and approvals.', 'Accurate BOM information.', 'Reuse of existing designs.', 'Faster engineering changes.'] }],
    takeaway: 'Central data, controlled revisions, accurate BOMs, reuse and faster changes.',
  },
  '5.2': {
    blocks: [
      {
        list: [
          '**Initial cost:** licenses, servers, and setup may be expensive for a small company.',
          '**Training:** engineers must learn check-in, check-out, and workflows.',
          '**Implementation:** connecting PDM with CAD and ERP systems can be complex.',
          '**Data migration:** old files may have duplicates or missing information.',
          '**Resistance to change:** some users prefer local folders.',
          '**Maintenance:** administration, backups, and upgrades are required.',
        ],
      },
    ],
    takeaway: 'PDM costs money, training and effort to set up and maintain.',
  },
  '5.3': {
    blocks: [
      {
        table: [
          ['Advantages', 'Disadvantages'],
          ['Centralized data', 'Initial investment'],
          ['Revision control', 'Training needs'],
          ['Better collaboration', 'Implementation effort'],
          ['Design reuse', 'Data migration'],
          ['Traceability', 'Ongoing maintenance'],
        ],
      },
      { key: 'PDM is not simply a software purchase. Its success depends on clear rules, clean data, trained people, and proper planning.', label: 'Important conclusion' },
    ],
    takeaway: 'PDM succeeds through clear rules, clean data, trained people and planning, not just software.',
  },
  '6.1': { blocks: [{ p: 'List where files are kept, who creates them, who approves them, and what problems occur. The people who do the daily work should take part.' }], takeaway: 'Start by understanding how work is done today.' },
  '6.2': {
    blocks: [
      {
        table: [
          ['Area', 'Question to answer'],
          ['CAD', 'Which CAD tools must be connected?'],
          ['Users', 'How many people create data and how many only view it?'],
          ['Workflow', 'Which approvals are needed?'],
          ['Location', 'Are users at one site or several?'],
          ['Integration', 'Must data pass to an ERP system?'],
        ],
      },
    ],
    takeaway: 'Write down the requirements before choosing a system.',
  },
  '6.3': {
    blocks: [{ p: "Compare products on CAD integration, ease of use, total cost, vendor support, and the ability to grow. A trial with the company's own files is more useful than a general demonstration." }],
    takeaway: "Test the software with the company's own files.",
  },
  '6.4': { blocks: [{ p: 'Decide the folder structure, part numbering, mandatory properties, revision scheme, lifecycle states, and user permissions **before** loading data.' }], takeaway: 'Set the rules before loading any data.' },
  '6.5': {
    blocks: [{ steps: ['Identify duplicate and obsolete files.', 'Repair missing references in assemblies.', 'Fill in essential properties.', 'Load a small sample and check it.', 'Load the remaining data and verify the results.'] }, { film: 1 }],
    takeaway: 'Clean the data first, then migrate it in small, checked steps.',
  },
  '6.6': { blocks: [{ p: 'Start with one team or product. Train users on real tasks, collect their difficulties, and correct the rules before wider use.' }], takeaway: 'Pilot with one team, learn, then roll out.' },
  '6.7': { blocks: [{ p: 'Provide support during the first weeks. Back up both the vault and the database, and test that they can be restored. Review workflows regularly.' }], takeaway: 'Support users, back up and test restores, and keep improving.' },
  '6.8': {
    blocks: [
      {
        table: [
          ['Mistake', 'Better approach'],
          ['Migrating every old file', 'Move active and required data first'],
          ['Very long workflows', 'Keep only necessary approvals'],
          ['Training only once', 'Give refresher and new-user training'],
          ['No owner for the system', 'Appoint an administrator'],
          ['Ignoring user feedback', 'Review problems with users'],
        ],
      },
    ],
    takeaway: 'Avoid the common mistakes: migrate only what is needed, keep workflows short, keep training going.',
  },
  '7.1': {
    blocks: [
      { def: 'ERP (Enterprise Resource Planning) manages purchasing, stock, production planning, and finance. PDM manages design data. Integration transfers released part and BOM information to ERP, which reduces retyping.' },
      {
        table: [
          ['Information', 'PDM', 'ERP'],
          ['CAD models', 'Yes', 'No'],
          ['Design revisions', 'Yes', 'Reference only'],
          ['BOM', 'Design structure', 'Planning and purchase'],
          ['Stock quantity', 'No', 'Yes'],
          ['Supplier orders', 'No', 'Yes'],
        ],
      },
      { film: 8 },
    ],
    takeaway: 'PDM owns design data; ERP owns stock, orders and planning. Integration passes released data across.',
  },
  '7.2': {
    blocks: [{ p: 'A CAM programmer uses the released model to create toolpaths. An analyst uses it for simulation. If the design is revised, the where-used and reference links help identify CNC programs and reports that need review.' }],
    takeaway: 'Reference links show which CNC programs and analysis reports a revision affects.',
  },
  '7.3': {
    blocks: [
      {
        table: [
          ['Data state', 'Designer', 'Manager', 'Production'],
          ['Work in Progress', 'Edit', 'View', 'No access'],
          ['In Review', 'View', 'Approve or reject', 'No access'],
          ['Released', 'View', 'View', 'View'],
          ['Obsolete', 'View', 'View', 'No access'],
        ],
        note: 'The table is one possible arrangement. Each company sets its own rules.',
      },
    ],
    takeaway: 'Permissions depend on both the role and the state of the data.',
  },
  '7.4': {
    blocks: [
      {
        list: [
          'Give each user an individual account and strong sign-in.',
          'Allow only the access that the job requires.',
          'Remove access promptly when a person leaves.',
          'Keep backups in a separate location.',
          'Review the activity history for unusual downloads.',
          'Share limited, view-only files with suppliers where possible.',
        ],
      },
    ],
    takeaway: 'Individual accounts, least access, separate backups and activity reviews protect product data.',
  },
  '7.5': {
    blocks: [
      {
        table: [
          ['Point', 'On-premises', 'Cloud'],
          ['Servers', 'Owned by the company', 'Managed by the provider'],
          ['Cost pattern', 'Higher starting cost', 'Subscription'],
          ['Updates', 'Planned by the company', 'Mostly handled by provider'],
          ['Access', 'Company network or VPN', 'Through the internet'],
        ],
      },
    ],
    takeaway: 'On-premises means owning the servers; cloud means a subscription with the provider running them.',
  },
  '8.1': {
    blocks: [
      { p: 'Let us understand how product data is managed while developing a new industrial CNC machine.' },
      { p: 'The company plans an energy-efficient CNC machine. **Data:** customer requirements, concept sketches, and target specifications. **Role of PDM:** stores concept documents so they can be found later.' },
    ],
    takeaway: 'Even concept documents belong in PDM so they can be found later.',
  },
  '8.2': {
    blocks: [{ p: 'Engineers design the machine bed, column, spindle housing, worktable, ball screw, and tool changer. **Data:** CAD models, drawings, and materials. **Role of PDM:** controls check-out, assembly relationships, and revisions.' }],
    takeaway: 'In design, PDM controls check-out, assembly links and revisions.',
  },
  '8.3': {
    blocks: [{ p: 'A spindle prototype is tested for speed, temperature, vibration, load, and accuracy. **Data:** test reports and design changes. **Role of PDM:** links each result to the design revision that was tested.' }],
    takeaway: 'Each test result is linked to the exact revision that was tested.',
  },
  '8.4': {
    blocks: [{ p: 'The validated design is released. **Data:** drawings, BOM, CNC programs, and inspection plans. **Role of PDM:** gives the shop floor the released versions.' }, { film: 4 }],
    takeaway: 'The shop floor gets only released versions.',
  },
  '8.5': {
    blocks: [{ p: 'A customer reports spindle noise after six months. **Data:** the drawing revision and bearing specification used in that machine. **Role of PDM:** helps the service team identify the correct replacement part.' }],
    takeaway: 'Service finds the right spare from the revision built into that machine.',
  },
  '8.6': {
    blocks: [{ p: 'An old machine is dismantled. **Data:** material and component records. **Role of PDM:** marks obsolete designs and keeps records for reuse, recycling, and spare parts.' }],
    takeaway: 'At end-of-life, PDM marks designs obsolete and keeps records for recycling and spares.',
  },
  '8.7': {
    blocks: [
      {
        table: [
          ['Stage', 'Main data', 'Who uses it'],
          ['Concept', 'Requirements and sketches', 'Management, design'],
          ['Design', 'Models and drawings', 'Design'],
          ['Testing', 'Reports and changes', 'Design, quality'],
          ['Manufacturing', 'BOM, programs, plans', 'Production, purchase'],
          ['Service', 'Manuals and spare lists', 'Service team'],
          ['End-of-life', 'Material records', 'Recycling and support teams'],
        ],
      },
    ],
    takeaway: 'Different stages create different data for different teams, all kept in PDM.',
  },
  '9.1': {
    blocks: [
      { h: 'Example: designing a mechanical bracket' },
      {
        table: [
          ['Parameter', 'Requirement'],
          ['Material', 'Mild Steel'],
          ['Thickness', '8 mm'],
          ['Maximum load', '500 N'],
          ['Manufacturing process', 'Laser cutting and bending'],
          ['Surface finish', 'Powder coating'],
          ['Application', 'Machine mounting'],
        ],
      },
      { p: 'PDM stores this requirement sheet together with the bracket model.' },
    ],
    takeaway: 'Requirements are stored with the model they belong to.',
  },
  '9.2': {
    blocks: [{ p: '2D drawings show dimensions, views, and tolerances. 3D models show the component geometry. PDM keeps the two linked, so engineers can check that the drawing is updated when the model changes.' }],
    takeaway: 'PDM keeps the drawing linked to its model.',
  },
  '9.3': {
    blocks: [{ p: 'The bracket is tested by simulation and physical testing for its 500 N load. If it bends too much, the design is modified. PDM keeps the analysis report with the tested revision.' }],
    takeaway: 'The analysis report stays with the revision it tested.',
  },
  '9.4': {
    blocks: [
      { p: 'Design, manufacturing, and quality engineers review the dimensions, material, and manufacturing feasibility. After approval, the status changes from **In Review** to **Released**, and PDM records who approved it.' },
      { film: 4 },
    ],
    takeaway: 'Release happens only after review, and PDM records who approved it.',
  },
  '10.1': {
    blocks: [
      { key: 'The following cases are fictional and are written for learning.', label: 'Note' },
      { table: [['', 'Case'], ['Situation', 'Fixture drawings are stored on five computers. A welding fixture is made from an old drawing, and the locating pins do not match the component.'], ['Action', 'The company creates a vault, assigns drawing numbers, and allows the shop floor to view released drawings only.'], ['Result', 'Operators can identify the current revision. The design team also finds standard clamps that can be reused.'], ['Lesson', '**Control of release matters as much as central storage.**']] },
    ],
    takeaway: 'Control of release matters as much as central storage.',
  },
  '10.2': {
    blocks: [
      { table: [['', 'Case'], ['Situation', 'Two designers create nearly identical shafts with different part numbers, so the purchase team orders small quantities of both.'], ['Action', 'Shaft properties such as diameter, length, and material are made mandatory. Designers search before creating a part.'], ['Result', 'One shaft is kept as the standard, and the other is marked obsolete.'], ['Lesson', '**Good metadata makes reuse possible.**']] },
    ],
    takeaway: 'Good metadata makes reuse possible.',
  },
  '10.3': {
    blocks: [
      { table: [['', 'Case'], ['Situation', 'A customer needs a spindle bearing for a machine supplied three years ago. The design has changed since then.'], ['Action', 'The service engineer checks the BOM revision recorded for that machine serial number.'], ['Result', 'The correct bearing is identified without relying on the latest design.'], ['Lesson', '**The latest revision is not always the one inside an older product.**']] },
    ],
    takeaway: 'The latest revision is not always the one inside an older product.',
  },
  '10.4': {
    blocks: [
      { table: [['', 'Case'], ['Situation', 'An auditor asks why the material of a bracket was changed and who approved it.'], ['Action', 'The team opens the change history, ECR, analysis report, ECO, and approval record.'], ['Result', 'The reason and approval can be shown in order.'], ['Lesson', '**Traceability depends on recording decisions at the time they are made.**']] },
    ],
    takeaway: 'Traceability depends on recording decisions at the time they are made.',
  },
  '11.1': {
    blocks: [
      { p: 'Follow a pump shaft from creation to a revision. The film below walks through the whole exercise.' },
      { film: 1 },
      {
        steps: [
          'Create a new item and obtain part number **PMP-SH-001**.',
          'Enter description, material (Stainless Steel 304), and designer.',
          'Model the shaft with a 30 mm diameter and prepare its drawing.',
          'Check in both files and submit them for review.',
          'The manager and quality engineer approve, and Rev A is released.',
          'A customer need leads to an ECR to increase the diameter to 32 mm.',
          'After approval, the ECO authorizes Rev B. Check where the shaft is used, including the impeller bore and bearings.',
          'Update the model, drawing, and affected parts, then release them. Rev A remains in history.',
        ],
      },
    ],
    takeaway: 'One shaft, created, released as Rev A, changed by ECR and ECO, and released as Rev B with Rev A kept in history.',
  },
  '11.2': {
    blocks: [
      {
        table: [
          ['Step', 'Revision', 'State'],
          ['New design', 'A', 'Work in Progress'],
          ['Submitted', 'A', 'In Review'],
          ['Approved', 'A', 'Released'],
          ['Change started', 'B', 'Work in Progress'],
          ['Change submitted', 'B', 'In Review'],
          ['Change approved', 'B', 'Released'],
        ],
      },
      { film: 7 },
    ],
    takeaway: 'Each revision passes through Work in Progress, In Review and Released.',
  },
  '11.3': {
    blocks: [
      { key: 'Why must the impeller bore be checked? A larger shaft will not fit an unchanged bore, so related parts must be changed together.', label: 'Think about it' },
      { film: 6 },
    ],
    takeaway: 'A change to one part can force changes to the parts it fits into.',
  },
  '12.1': {
    blocks: [
      {
        table: [
          ['Role', 'Main work'],
          ['Design engineer', 'Creates and checks in designs'],
          ['PDM administrator', 'Manages users, workflows, and backups'],
          ['Document controller', 'Controls release and distribution'],
          ['PDM/PLM consultant', 'Studies processes and implements systems'],
        ],
      },
    ],
    takeaway: 'PDM work ranges from design engineering to administration, document control and consulting.',
  },
  '12.2': {
    blocks: [{ list: ['Basic CAD and engineering drawing.', 'BOM preparation and part numbering.', 'Change and revision control.', 'Basic database and ERP concepts.', 'Clear communication with different departments.'] }],
    takeaway: 'CAD, BOMs, change control, data basics and clear communication.',
  },
  '12.3': {
    blocks: [{ p: 'PDM is increasingly offered through cloud services and connected with digital thread initiatives. Some tools use artificial intelligence to help classify parts or find similar designs. Results from such tools should still be checked by an engineer.' }],
    takeaway: 'Cloud, digital thread and AI-assisted search are growing, but an engineer still checks the results.',
  },
  '13.1': {
    blocks: [
      {
        steps: [
          'What is the full form of PDM?',
          'What is a data vault?',
          'State the purpose of check-out.',
          'What is the difference between a version and a revision?',
          'What is metadata? Give three examples.',
          'What is a where-used search?',
          'Differentiate between ECR and ECO.',
          'Name four lifecycle states.',
        ],
      },
    ],
    takeaway: 'Answer these before checking 13.3.',
  },
  '13.2': {
    blocks: [
      {
        steps: [
          'Explain the need for PDM in a manufacturing company.',
          'Compare PDM and PLM with an example.',
          'Describe the steps to implement PDM.',
          'Explain the advantages and disadvantages of PDM.',
          'Explain how an engineering change is managed.',
        ],
      },
    ],
    takeaway: 'Use the chapters and the film to build full answers.',
  },
  '13.3': {
    blocks: [
      {
        table: [
          ['No.', 'Answer'],
          ['1', 'Product Data Management'],
          ['2', 'Secure central storage for files'],
          ['3', 'To stop two users editing one file at once'],
          ['4', 'A version records a check-in, while a revision is a formal release'],
          ['5', 'Data about a file, such as part number, material, and owner'],
          ['6', 'A list of assemblies that use a part'],
          ['7', 'ECR requests a change, while ECO authorizes it'],
          ['8', 'Work in Progress, In Review, Released, Obsolete'],
        ],
      },
    ],
    takeaway: 'Check your answers and revisit any lesson you missed.',
  },
  '13.4': {
    blocks: [
      {
        table: [
          ['Term', 'Meaning'],
          ['BOM', 'Bill of Materials'],
          ['CAD', 'Computer-Aided Design'],
          ['CAE', 'Computer-Aided Engineering'],
          ['CAM', 'Computer-Aided Manufacturing'],
          ['ECO', 'Engineering Change Order'],
          ['ECR', 'Engineering Change Request'],
          ['EBOM', 'Engineering Bill of Materials'],
          ['MBOM', 'Manufacturing Bill of Materials'],
          ['ERP', 'Enterprise Resource Planning'],
          ['PDM', 'Product Data Management'],
          ['PLM', 'Product Lifecycle Management'],
        ],
      },
      { key: 'PDM gives a company control over its engineering data. With clear rules and trained users, it helps teams find, share, and change product information with confidence.', label: 'Conclusion' },
    ],
    takeaway: 'PDM gives a company control over its engineering data.',
  },
};
