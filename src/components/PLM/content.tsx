import type { ReactNode } from 'react';
import {
  Box,
  Cpu,
  Factory,
  FileText,
  Gauge,
  Layers,
  Lightbulb,
  PenTool,
  Recycle,
  Ruler,
  ShieldCheck,
  Thermometer,
  Users,
  Waves,
  Weight,
  Wrench,
  Zap,
  Search,
  BarChart3,
  ClipboardCheck,
  Package,
  Truck,
  DollarSign,
  ScrollText,
} from 'lucide-react';
import { Benefit, Def, Example, IconCards, Key, Label, List, P, Points, Role, Steps, Table } from './ui';
import { lazy, Suspense } from 'react';
import { StageStrip } from './visuals/lifecycle';
import { ProductHero, ProductShowcase, SectionHead, SimpleVsComplex } from './visuals/product';
import { LifecycleHero, OrderStages, PumpJourney } from './visuals/journey';
import { DesignRelease, PlmHero } from './visuals/plmIntro';
import { CompareHero, LayerCompare, SortStatements } from './visuals/compare';
import {
  ApprovalWorkflow,
  BracketLoad,
  CAR_STRUCTURE,
  CamToolpath,
  CaxFlow,
  ChangeSteps,
  ConrodBuild,
  DigitalThread,
  EcoDocument,
  EcrEcoFlow,
  PUMP_BOM,
  PdmVsPlm,
  PumpExploded,
  RevisionTimeline,
  Tree,
} from './visuals/diagrams';
import { Balance, CatchEarly, ChangeBroadcast, FourPillars, GlobalTeams, ProblemCards, QualitySpec, ScatterVsVault, ShaftRevision, TimeBars, TIME_ROWS } from './visuals/why';
import { CncMachine3D, ConceptBoard, DesignReview, EndOfLife, MFG_STEPS, SERVICE_STEPS, Sequence, SpindleTests, TwoDThreeD, ValidationLoop } from './visuals/stages';

export interface SubContent {
  /** replaces the plain title block with a compact visual hero (it renders the h1) */
  hero?: (m: { id: string; title: string }) => ReactNode;
  /** main theory */
  body: () => ReactNode;
  /** compact supporting visual shown beside the theory on wide screens (below it on small ones) */
  aside?: () => ReactNode;
  /** full-width examples after the theory */
  after?: () => ReactNode;
  takeaway: ReactNode;
}

/** a benefit card used across Chapter 4 */
function BenefitBlock({ lead, example, benefit, extra }: { lead: ReactNode; example: ReactNode; benefit: ReactNode; extra?: ReactNode }) {
  return (
    <>
      <Def>{lead}</Def>
      {extra}
      <Example>
        <P>{example}</P>
      </Example>
      <Benefit>{benefit}</Benefit>
    </>
  );
}

/** Chapter 6 stage layout */
function StageBlock({ idx, intro, activities, numbered, example, role }: { idx: number; intro: ReactNode; activities: string[]; numbered?: boolean; example: ReactNode; role: ReactNode }) {
  return (
    <>
      <StageStrip active={idx} />
      {intro}
      <div className="space-y-2">
        <Label>Activities involved</Label>
        {numbered ? <Steps items={activities} /> : <List items={activities} cols={2} />}
      </div>
      {example}
      <Role>{role}</Role>
    </>
  );
}

const BomAnimation = lazy(() => import('./gearbox/BomAnimation'));
const CadAnimation = lazy(() => import('./gearbox/CadAnimation'));
const AeroCinematic = lazy(() => import('./gearbox/AeroCinematic'));
const EcmAnimation = lazy(() => import('./gearbox/EcmAnimation'));
const PdmAnimation = lazy(() => import('./gearbox/PdmAnimation'));

export const CONTENT: Record<string, SubContent> = {
  /* ═════════ Chapter 1 ═════════ */
  '1.1': {
    hero: ({ id, title }) => <ProductHero id={id} title={title} />,
    body: () => (
      <>
        <ProductShowcase />
        <SimpleVsComplex />
      </>
    ),
    takeaway: 'Products range from a single component, like a shaft, to complex systems, like an automobile with thousands of components.',
  },
  '1.2': {
    hero: ({ id, title }) => <LifecycleHero id={id} title={title} />,
    body: () => (
      <>
        <PumpJourney />
        <OrderStages />
      </>
    ),
    after: () => (
      <section className="space-y-3">
        <SectionHead title="The same lifecycle for an aircraft" sub="A larger, more complex product passes through the same journey — from requirements to recycling." />
        <Suspense fallback={<div className="grid aspect-video w-full place-items-center rounded-2xl bg-[#05070b] text-xs font-semibold text-slate-400">Loading 3D aircraft film…</div>}>
          <AeroCinematic />
        </Suspense>
      </section>
    ),
    takeaway: "A product's lifecycle does not end at the sale — service, maintenance and end-of-life management are part of the journey too.",
  },
  '1.3': {
    hero: ({ id, title }) => <PlmHero id={id} title={title} />,
    body: () => <DesignRelease />,
    takeaway: 'With PLM, every authorized department works from the same, correct product information — no different versions of the same design.',
  },
  '1.4': {
    hero: ({ id, title }) => <CompareHero id={id} title={title} />,
    body: () => (
      <>
        <LayerCompare />
        <SortStatements />
      </>
    ),
    takeaway: 'The lifecycle describes the product stages; PLM controls the information and workflows across those stages.',
  },

  /* ═════════ Chapter 2 ═════════ */
  '2.1': {
    body: () => (
      <>
        <P>Before learning advanced PLM concepts, students must understand the important terms in this chapter. The first is PDM.</P>
        <Def term="PDM">PDM stands for Product Data Management. PDM is the process of managing engineering-related product information such as CAD files, drawings, specifications, documents, and revisions.</Def>
        <Key>PDM generally focuses on managing product engineering data, while PLM covers a broader range of product lifecycle activities.</Key>
      </>
    ),
    aside: () => <PdmVsPlm size="full" />,
    after: () => (
      <>
        <Example>
          <P>An engineer creates a shaft drawing using SolidWorks.</P>
          <P>The drawing is saved in a PDM system. Another engineer can access the approved drawing instead of searching through multiple folders or asking for it through email.</P>
        </Example>
        <Suspense fallback={<div className="aspect-video w-full animate-pulse rounded-2xl bg-blue-50" />}>
          <PdmAnimation />
        </Suspense>
      </>
    ),
    takeaway: 'PDM manages engineering data (CAD files, drawings, specifications, documents, revisions); PLM covers the wider lifecycle.',
  },
  '2.2': {
    body: () => (
      <>
        <Def term="CAD">CAD stands for Computer-Aided Design. CAD software is used to create 2D drawings and 3D models of products and components.</Def>
        <CaxFlow active="CAD" />
        <Label>Examples of CAD software</Label>
        <div className="flex flex-wrap gap-2">
          {['SolidWorks', 'CATIA', 'Siemens NX', 'AutoCAD', 'PTC Creo'].map((s) => (
            <span key={s} className="rounded-xl border border-blue-200 bg-gradient-to-br from-white to-blue-50 px-3 py-1.5 text-[14px] font-extrabold text-blue-800 shadow-sm">
              {s}
            </span>
          ))}
        </div>
        <ConrodBuild />
        <Example title="Real-time example">
          <P>A mechanical engineer wants to design a connecting rod for an automobile engine.</P>
          <P>Using CAD software, the engineer creates a 3D model, defines dimensions, adds features, and prepares the engineering drawing.</P>
        </Example>
      </>
    ),
    after: () => (
      <Suspense fallback={<div className="aspect-video w-full animate-pulse rounded-2xl bg-blue-50" />}>
        <CadAnimation />
      </Suspense>
    ),
    takeaway: 'CAD creates the 2D drawings and 3D models — the starting point of product engineering data.',
  },
  '2.3': {
    body: () => (
      <>
        <Def term="CAM">CAM stands for Computer-Aided Manufacturing. CAM software is used to plan and generate manufacturing instructions for machines, especially CNC machines.</Def>
        <CaxFlow active="CAM" />
        <CamToolpath />
        <Example>
          <P>An engineer designs an aluminium component using CAD software. The CAM software uses that model to generate machining toolpaths and CNC programs.</P>
          <P>These instructions help the CNC machine perform operations such as milling, turning, drilling, boring and pocket machining.</P>
        </Example>
      </>
    ),
    takeaway: 'CAM turns the CAD model into toolpaths and CNC programs for milling, turning, drilling, boring and pocket machining.',
  },
  '2.4': {
    body: () => (
      <>
        <Def term="CAE">CAE stands for Computer-Aided Engineering. CAE is used to analyse and simulate product performance before manufacturing. It helps engineers identify possible problems in a design.</Def>
        <CaxFlow active="CAE" />
        <Label>Common CAE applications</Label>
        <IconCards
          cols={3}
          items={[
            { icon: Layers, title: 'Structural analysis' },
            { icon: Thermometer, title: 'Thermal analysis' },
            { icon: Waves, title: 'Fluid flow analysis' },
            { icon: Gauge, title: 'Vibration analysis' },
            { icon: Cpu, title: 'Motion analysis' },
          ]}
        />
        <BracketLoad />
        <Example>
          <P>A mechanical engineer designs a machine bracket. Before manufacturing it, the engineer performs structural analysis to check whether the bracket can withstand a load of 500 N.</P>
          <P>The analysis helps identify high-stress areas and possible deformation.</P>
        </Example>
      </>
    ),
    takeaway: 'CAE analyses and simulates performance before manufacturing, so problems such as high stress or deformation are found early.',
  },
  '2.5': {
    body: () => (
      <>
        <Def term="BOM">BOM stands for Bill of Materials. A BOM is a structured list of all the raw materials, components, subassemblies, and quantities required to manufacture a product.</Def>
        <div className="grid gap-4 lg:grid-cols-2">
          <Tree root={PUMP_BOM} title="Example · water pump BOM" />
          <div className="space-y-3">
            <PumpExploded />
            <Table head={['Component', 'Quantity']} rows={PUMP_BOM.children!.map((c) => [c.name, String(c.qty)])} />
          </div>
        </div>
        <Key label="Why it matters">A BOM helps the manufacturing and purchase departments understand what components are required to manufacture the final product.</Key>
      </>
    ),
    after: () => (<Suspense fallback={<div className="aspect-video w-full animate-pulse rounded-2xl bg-blue-50" />}><BomAnimation /></Suspense>),
    takeaway: 'A BOM lists every material, component, subassembly and quantity needed to build the product.',
  },
  '2.6': {
    body: () => (
      <>
        <Def term="ECM">Engineering Change Management is the process of controlling and managing modifications to product designs, drawings, specifications, and manufacturing information.</Def>
        <ChangeSteps title="Example · shaft diameter change" before="Ø 20 mm" after="Ø 25 mm" what="20 mm is insufficient for the required application" steps={['Reviewed', 'Approved', 'Documented', 'Communicated to departments']} />
        <Example>
          <P>An engineer discovers that a shaft diameter of 20 mm is insufficient for the required application. The engineering team decides to increase it to 25 mm.</P>
          <P>The change must be reviewed, approved, documented, and communicated to the relevant departments. This process is called Engineering Change Management.</P>
        </Example>
      </>
    ),
    after: () => (
      <Suspense fallback={<div className="aspect-video w-full animate-pulse rounded-2xl bg-blue-50" />}>
        <EcmAnimation />
      </Suspense>
    ),
    takeaway: 'Every engineering change is reviewed, approved, documented and communicated — that controlled process is ECM.',
  },
  '2.7': {
    body: () => (
      <>
        <Def term="Revision control">Revision control is the process of tracking changes made to engineering documents and product designs.</Def>
        <Label>Example · a component drawing has three revisions</Label>
        <Table
          head={['Revision', 'Description']}
          rows={[
            ['Rev A', 'Initial drawing'],
            ['Rev B', 'Hole diameter changed'],
            ['Rev C', 'Material specification updated'],
          ]}
        />
        <Key label="Why it matters">Revision control helps prevent engineers and production teams from accidentally using outdated drawings.</Key>
      </>
    ),
    aside: () => <RevisionTimeline size="full" />,
    takeaway: 'Revision control (Rev A → B → C) tracks every change so nobody builds from an outdated drawing.',
  },
  '2.8': {
    body: () => (
      <>
        <Def term="ECO">An Engineering Change Order is an official document used to authorize and communicate an approved engineering change. It defines what needs to be changed, why the change is required, and which departments are affected.</Def>
        <Example title="Example · automotive gearbox">
          <P>A company manufactures an automotive gearbox. During testing, engineers identify that one gear is producing excessive noise. The engineering team decides to modify the gear tooth design.</P>
        </Example>
        <Label>The ECO may contain</Label>
        <EcoDocument />
        <Key label="Importance">ECO ensures that design modifications are officially approved and communicated before implementation.</Key>
      </>
    ),
    takeaway: 'An ECO is the official document that authorizes and communicates an approved change before it is implemented.',
  },
  '2.9': {
    body: () => (
      <>
        <Def term="ECR">An Engineering Change Request is a formal request to modify an existing product, design, or manufacturing process.</Def>
        <Key>An ECR does not automatically approve a change. It starts the evaluation process.</Key>
        <EcrEcoFlow />
        <Example>
          <P>A customer reports that a machine bracket is bending during operation. The design engineer raises an ECR requesting an increase in bracket thickness from 5 mm to 8 mm.</P>
          <P>The engineering team reviews the request and checks whether the modification is technically and economically suitable. If approved, the change can proceed through the ECO process.</P>
        </Example>
        <Label>Difference between ECR and ECO</Label>
        <Table
          head={['ECR', 'ECO']}
          rows={[
            ['Requests a change.', 'Authorizes an approved change.'],
            ['Starts the evaluation process.', 'Controls implementation.'],
            ['May be accepted or rejected.', 'Communicates the approved modification.'],
            ['Example: Request to increase thickness.', 'Example: Approved thickness change from 5 mm to 8 mm.'],
          ]}
        />
      </>
    ),
    takeaway: 'ECR asks for a change and starts evaluation; ECO authorizes the approved change and controls its implementation.',
  },
  '2.10': {
    body: () => (
      <>
        <Def term="Product structure">Product structure describes how different components and subassemblies are organized to create a complete product.</Def>
        <P>Example — an automobile can be divided into engine, transmission, chassis, suspension, brake, electrical and interior assemblies.</P>
        <P>Each assembly contains several smaller components. For example: Engine assembly → Cylinder block, piston, connecting rod, crankshaft, valves, and other components.</P>
        <Key label="PLM's role">PLM systems help organize this information through product structures and BOMs.</Key>
      </>
    ),
    aside: () => <Tree root={CAR_STRUCTURE} size="full" title="Automobile product structure" />,
    takeaway: 'Product structure breaks a product into assemblies and components — PLM organizes it with product structures and BOMs.',
  },
  '2.11': {
    body: () => (
      <>
        <Def term="Workflow management">Workflow management is the process of defining and controlling the sequence of activities performed by different people or departments.</Def>
        <ApprovalWorkflow />
        <Example title="Example · drawing approval workflow">
          <P>Design Engineer creates the engineering drawing → Design Manager reviews technical details → Quality Department checks drawing and specifications → Approved Drawing is released for production.</P>
          <P>This process ensures that drawings are reviewed and approved before manufacturing begins.</P>
        </Example>
      </>
    ),
    takeaway: 'A workflow fixes who does what, in what order — so drawings are reviewed and approved before manufacturing begins.',
  },
  '2.12': {
    body: () => (
      <>
        <Def term="Digital thread">A Digital Thread is the connected flow of product information throughout the product lifecycle. It connects information from design, engineering, manufacturing, quality, and service.</Def>
        <DigitalThread />
        <Example>
          <P>
            If an automobile manufacturer changes the material of a particular component, the related information can be connected to engineering drawings, material specifications, BOM, manufacturing instructions, quality inspection requirements
            and service documentation.
          </P>
          <P>This connected information helps departments understand the impact of a product change.</P>
        </Example>
      </>
    ),
    takeaway: 'The digital thread links all product information so the impact of a change can be seen across every department.',
  },

  /* ═════════ Chapter 3 ═════════ */
  '3.1': {
    body: () => (
      <>
        <P>Modern manufacturing companies develop products with hundreds or thousands of components. These products involve multiple departments, suppliers, engineers, production teams, and customers.</P>
        <P>Managing all product information manually becomes difficult as the company grows. This creates problems such as:</P>
        <ProblemCards />
        <Key label="The answer">PLM helps companies manage these challenges through structured product data and processes.</Key>
        <Label>Seven reasons industries need PLM</Label>
        <IconCards
          cols={4}
          items={[
            { icon: FileText, title: 'Manage engineering data' },
            { icon: ShieldCheck, title: 'Avoid design errors' },
            { icon: Users, title: 'Improve communication' },
            { icon: Zap, title: 'Reduce development time' },
            { icon: ClipboardCheck, title: 'Maintain product quality' },
            { icon: Wrench, title: 'Manage product changes' },
            { icon: Truck, title: 'Support global collaboration' },
          ]}
        />
      </>
    ),
    takeaway: 'As products and companies grow, manual information management fails — PLM replaces it with structured data and processes.',
  },
  '3.2': {
    body: () => (
      <>
        <P>In a manufacturing company, engineers create many files — 2D drawings, 3D CAD models, assembly drawings, material specifications, inspection reports, manufacturing documents and technical datasheets.</P>
        <P>If all these files are stored separately on individual computers, managing them becomes difficult.</P>
        <ScatterVsVault />
        <Example title="Practical example · automotive fixtures">
          <P>Consider a company manufacturing automotive fixtures. The design department has created 100 fixture drawings. Some files are stored on one engineer's computer, while other files are stored in shared folders.</P>
          <P>When another engineer needs a drawing, they may accidentally use an outdated version.</P>
        </Example>
        <Key label="Solution">A PLM system provides controlled storage and access to engineering information.</Key>
      </>
    ),
    takeaway: 'PLM gives engineering files one controlled home, so nobody picks up an outdated version by accident.',
  },
  '3.3': {
    body: () => (
      <>
        <P>Design errors can lead to manufacturing defects, rework, material wastage, and increased costs. PLM helps control design information and communicate approved changes.</P>
        <ShaftRevision />
        <Example title="Practical example">
          <P>An engineer creates a shaft drawing with a diameter of 30 mm. Later, the design is modified to 32 mm.</P>
          <P>If the production team continues using the old 30 mm drawing, incorrect components may be manufactured.</P>
          <P>With proper PLM revision control and drawing release procedures, the latest approved drawing can be identified and used.</P>
        </Example>
      </>
    ),
    takeaway: 'Revision control and drawing release make sure production always uses the latest approved drawing.',
  },
  '3.4': {
    body: () => (
      <>
        <P>Manufacturing companies depend on coordination between multiple departments. For example:</P>
        <IconCards
          cols={3}
          items={[
            { icon: PenTool, title: 'Design engineers', text: 'Prepare drawings.' },
            { icon: Package, title: 'Purchase teams', text: 'Purchase materials.' },
            { icon: Factory, title: 'Production teams', text: 'Manufacture components.' },
            { icon: ShieldCheck, title: 'Quality teams', text: 'Inspect components.' },
            { icon: Wrench, title: 'Service teams', text: 'Maintain the final product.' },
          ]}
        />
        <Def>PLM connects these departments through shared product information and controlled workflows.</Def>
        <ChangeBroadcast />
        <Example title="Practical example">
          <P>
            A design engineer changes the thickness of a machine plate from 10 mm to 12 mm. The purchase department must know about the new material requirement. The production department must update the manufacturing process. The quality
            department must update the inspection requirements.
          </P>
          <P>PLM helps communicate the approved change to the relevant departments.</P>
        </Example>
      </>
    ),
    takeaway: 'One approved change reaches purchase, production and quality together through PLM’s shared information and workflows.',
  },
  '3.5': {
    body: () => (
      <>
        <P>Without proper information management, engineers spend significant time searching for drawings, checking revisions, and repeating work. PLM helps reduce these activities.</P>
        <TimeBars />
        <Table
          head={['Activity', 'Without organized PLM', 'With effective PLM']}
          rows={TIME_ROWS.map(([a, w, p]) => [a, `${w} days`, `${p} day${p > 1 ? 's' : ''}`])}
          note="Illustrative figures for educational understanding, not measured industry benchmarks."
        />
        <Key label="Result">By organizing data and workflows, companies can improve development efficiency.</Key>
      </>
    ),
    takeaway: 'Less time searching, coordinating and chasing approvals means faster product development.',
  },
  '3.6': {
    body: () => (
      <>
        <P>Product quality depends on correct design information, material selection, manufacturing procedures, and inspection standards. PLM helps maintain consistency across these activities.</P>
        <Example title="Example · precision automotive components">
          <P>A company manufactures precision automotive components. The engineering team defines:</P>
          <QualitySpec />
          <P>When this information is managed properly, the production and quality teams can work according to the approved requirements.</P>
        </Example>
      </>
    ),
    takeaway: 'Quality comes from consistent, approved requirements — PLM keeps dimensions, materials, finishes, tolerances and inspection methods consistent.',
  },
  '3.7': {
    body: () => (
      <>
        <P>Products frequently require changes due to:</P>
        <IconCards
          cols={3}
          items={[
            { icon: Users, title: 'Customer requirements' },
            { icon: Lightbulb, title: 'Design improvements' },
            { icon: Box, title: 'Material availability' },
            { icon: Factory, title: 'Manufacturing problems' },
            { icon: ShieldCheck, title: 'Safety requirements' },
            { icon: ScrollText, title: 'Regulatory requirements' },
          ]}
        />
        <Def>PLM supports structured engineering change management.</Def>
        <ChangeSteps
          title="Example · industrial machine base"
          before="Old mounting holes"
          after="Revised mounting holes"
          what="Customer requests a modification to the mounting holes"
          steps={['Evaluate the request', 'Update the drawing', 'Obtain approval', 'Communicate to manufacturing']}
        />
        <Example>
          <P>A customer requests a modification to the mounting holes of an industrial machine base. The engineering team evaluates the request, updates the drawing, obtains approval, and communicates the revised information to manufacturing.</P>
          <P>This helps avoid confusion between old and new designs.</P>
        </Example>
      </>
    ),
    takeaway: 'Changes are normal; structured change management keeps old and new designs from being confused.',
  },
  '3.8': {
    body: () => (
      <>
        <P>Large manufacturing companies may have engineering teams in different cities or countries. PLM supports collaboration by providing controlled access to product information.</P>
        <GlobalTeams />
        <Example>
          <P>An automobile company has a design team in India, a manufacturing plant in Germany, a component supplier in Japan and a testing team in the USA.</P>
          <P>These teams may need to work with common product information. A suitable PLM environment can help them collaborate while maintaining access permissions and data control.</P>
        </Example>
      </>
    ),
    takeaway: 'PLM lets teams in different countries work on common product information while keeping access permissions and data control.',
  },

  /* ═════════ Chapter 4 ═════════ */
  '4.1': {
    body: () => (
      <>
        <Def term="Benefits">Benefits are the positive business and operational outcomes a company receives by implementing PLM effectively.</Def>
        <BenefitBlock
          lead="PLM provides a structured environment for managing product information. Instead of storing documents across multiple uncontrolled locations, the company can maintain organized product records."
          example="An engineer needs the latest approved drawing of a CNC machine component. Rather than contacting several engineers, the engineer can access the controlled drawing from the PLM environment, subject to permissions."
          benefit="Saves time and reduces confusion."
        />
      </>
    ),
    takeaway: 'Centralized, organized product records: the latest approved drawing is one search away.',
  },
  '4.2': {
    body: () => (
      <BenefitBlock
        lead="PLM enables different departments to work with connected product information."
        extra={<ApprovalWorkflow />}
        example="The design department modifies a machine assembly. Manufacturing and quality teams can review the approved changes and update their respective activities."
        benefit="Improves communication and coordination."
      />
    ),
    takeaway: 'Connected information lets every team react to an approved change.',
  },
  '4.3': {
    body: () => (
      <>
        <Def>PLM can reduce unnecessary costs caused by:</Def>
        <IconCards
          cols={3}
          items={[
            { icon: FileText, title: 'Duplicate design work' },
            { icon: Factory, title: 'Incorrect component manufacturing' },
            { icon: Search, title: 'Repeated inspections' },
            { icon: Recycle, title: 'Material wastage' },
            { icon: Wrench, title: 'Unplanned engineering changes' },
            { icon: DollarSign, title: 'Rework and production delays' },
          ]}
        />
        <CatchEarly />
        <Example>
          <P>If a company identifies a dimensional issue during design validation instead of after mass production, it can avoid manufacturing a large batch of incorrect components.</P>
        </Example>
        <Benefit>Reduces avoidable production expenses.</Benefit>
      </>
    ),
    takeaway: 'Catching problems in design — not after mass production — avoids large, expensive batches of wrong parts.',
  },
  '4.4': {
    body: () => (
      <BenefitBlock
        lead="PLM helps streamline design reviews, document approvals, and engineering changes."
        example="An industrial equipment manufacturer can reuse an existing approved subassembly rather than redesigning the same component for every new machine."
        benefit="Reduces development time and encourages design reuse."
      />
    ),
    takeaway: 'Streamlined reviews and design reuse shorten development time.',
  },
  '4.5': {
    body: () => (
      <BenefitBlock
        lead="PLM supports traceability of design specifications, revisions, changes, and approvals."
        extra={<RevisionTimeline />}
        example="A manufacturer can trace which drawing revision and material specification were used for a particular product configuration."
        benefit="Improves consistency and supports quality investigations."
      />
    ),
    takeaway: 'Traceability of revisions and specifications improves consistency and supports quality investigations.',
  },
  '4.6': {
    body: () => (
      <BenefitBlock
        lead="PLM makes product information more accessible to authorized decision-makers."
        extra={
          <IconCards
            cols={4}
            items={[
              { icon: PenTool, title: 'Design impact' },
              { icon: DollarSign, title: 'Cost impact' },
              { icon: Factory, title: 'Manufacturing impact' },
              { icon: ShieldCheck, title: 'Quality impact' },
            ]}
          />
        }
        example="Before approving a new product modification, management can review its impact on design, cost, manufacturing, and quality."
        benefit="Decisions can be made using more complete information."
      />
    ),
    takeaway: 'Managers decide with the full picture — design, cost, manufacturing and quality impact.',
  },
  '4.7': {
    body: () => (
      <>
        <BenefitBlock
          lead="Some industries must maintain records of product designs, changes, testing, and approvals. PLM can help maintain these records and provide traceability."
          example="An aerospace manufacturer may need to trace the revision history and approval records of an aircraft component."
          benefit="Supports documentation, audits, and compliance activities."
        />
        <Key label="Note">PLM alone does not guarantee regulatory compliance.</Key>
      </>
    ),
    takeaway: 'PLM keeps the records and traceability that audits need — but PLM alone does not guarantee regulatory compliance.',
  },

  /* ═════════ Chapter 5 ═════════ */
  '5.1': {
    body: () => (
      <>
        <P>Open each advantage to read what it means and an example.</P>
        <Points
          items={[
            { title: 'Centralized data management', body: 'All authorized users can access controlled product information through a common system.', example: 'An engineer can find the approved CAD drawing without searching multiple computers.' },
            { title: 'Better design management', body: 'PLM helps manage CAD files, drawings, product structures, and revisions.', example: 'Engineers can identify whether a shaft drawing is at Revision A, B, or C.' },
            { title: 'Improved productivity', body: 'Automated workflows reduce repetitive administrative work.', example: 'Drawing approval requests can be routed to the relevant managers automatically.' },
            { title: 'Better product traceability', body: 'The organization can track the history of a product and its engineering modifications.', example: "A company can identify why a particular component's material specification was changed." },
            { title: 'Reduced duplication', body: 'Existing designs and components can be reused where appropriate.', example: 'An engineering company can reuse a standard mounting bracket in multiple machine designs.' },
            { title: 'Better cross-department coordination', body: 'Design, manufacturing, purchase, and quality teams can work with consistent product information.' },
            { title: 'Support for innovation', body: 'Engineers can spend more time on product development instead of searching for missing information.' },
          ]}
        />
      </>
    ),
    takeaway: 'PLM’s advantages: centralized data, better design management, productivity, traceability, reuse, coordination and more time for innovation.',
  },
  '5.2': {
    body: () => (
      <>
        <P>PLM provides many advantages, but implementation also involves certain challenges.</P>
        <Points
          tone="red"
          items={[
            { title: 'High initial investment', body: 'Implementing PLM may require software licenses, hardware, infrastructure, configuration, and consulting.', example: 'A small manufacturing company may find enterprise PLM software expensive.' },
            { title: 'Training requirements', body: 'Employees must learn how to use the new system and follow the required processes.', example: 'An experienced CAD engineer may need additional training to manage drawings and revisions in a PLM environment.' },
            { title: 'Complex implementation', body: 'Integrating PLM with existing CAD, ERP, manufacturing, and business systems can be complicated.', example: 'A company using different software systems across departments may need extensive integration work.' },
            { title: 'Data migration challenges', body: 'Old product information must be transferred into the new system.', example: 'Thousands of existing CAD files and drawings may contain missing descriptions, incorrect revision numbers, or duplicate records.' },
            { title: 'Resistance to change', body: 'Employees may prefer their existing methods of working.', example: 'An engineer who has managed drawings using local folders for many years may initially resist using a new PLM workflow.' },
            { title: 'Maintenance and administration', body: 'PLM requires system administration, upgrades, user management, backups, and technical support.' },
            { title: 'Data security risks', body: 'Product information may contain confidential engineering designs and intellectual property.', example: "Unauthorized access to an automobile company's new vehicle design could create serious commercial risks." },
          ]}
        />
      </>
    ),
    takeaway: 'PLM’s challenges: cost, training, complex integration, data migration, resistance to change, administration and security.',
  },
  '5.3': {
    body: () => (
      <>
        <Balance />
      </>
    ),
    aside: () => (
      <>
        <Key label="Important conclusion">PLM is not simply a software purchase. It is a combination of technology, people, processes, and data management. Its success depends on proper planning and implementation.</Key>
        <FourPillars />
      </>
    ),
    takeaway: 'PLM is not just software — it combines technology, people, processes and data, and succeeds only with proper planning and implementation.',
  },

  /* ═════════ Chapter 6 ═════════ */
  '6.1': {
    body: () => (
      <StageBlock
        idx={0}
        intro={
          <>
            <P>A product passes through several stages before reaching the customer. Each stage involves different activities, departments, and technologies. This chapter follows the development of a new industrial CNC machine.</P>
            <Def term="Stage 1">This is the first stage of product development. The company identifies a problem, customer requirement, or market opportunity and develops an idea for a new product.</Def>
          </>
        }
        activities={['Identifying customer needs.', 'Studying market requirements.', 'Analysing competitor products.', 'Defining product specifications.', 'Estimating product cost.', 'Evaluating technical feasibility.']}
        example={
          <>
            <ConceptBoard />
            <Example title="Real-time example">
              <P>A manufacturing company receives customer feedback that existing CNC machines consume too much electrical power. The company decides to develop a new energy-efficient CNC machine.</P>
              <P>The engineering and management teams discuss required machine capacity, maximum spindle speed, power consumption, machine dimensions, expected selling price and customer requirements. The initial concept is then prepared.</P>
            </Example>
          </>
        }
        role="PLM can help manage initial product requirements, concept documents, and related development information."
      />
    ),
    takeaway: 'Stage 1 turns a customer need or market opportunity into an initial product concept.',
  },
  '6.2': {
    body: () => (
      <StageBlock
        idx={1}
        numbered
        intro={<Def term="Stage 2">In this stage, engineers convert the product concept into technical designs. Design engineers use CAD software to create 2D drawings and 3D models.</Def>}
        activities={['Creating initial product layouts.', 'Selecting materials.', 'Designing individual components.', 'Creating assembly models.', 'Preparing engineering drawings.', 'Defining dimensions and tolerances.']}
        example={
          <>
            <CncMachine3D />
            <Example title="Real-time example · CNC machine design">
              <P>Engineers design the machine bed, column, spindle housing, worktable, ball screw, guideways and tool changer. The individual components are combined into a complete 3D assembly.</P>
            </Example>
          </>
        }
        role="PLM helps organize CAD files, drawings, component relationships, design revisions, and approvals."
      />
    ),
    takeaway: 'Stage 2 converts the concept into CAD drawings and 3D models — individual parts combined into a complete assembly.',
  },
  '6.3': {
    body: () => (
      <StageBlock
        idx={2}
        intro={
          <>
            <P>After completing the initial design, the engineering team develops prototypes and performs testing.</P>
            <Def term="Prototype">A prototype is an initial working or physical model of a product used to evaluate its performance.</Def>
          </>
        }
        activities={['Prototype manufacturing.', 'Material testing.', 'Structural analysis.', 'Functional testing.', 'Performance testing.', 'Design validation.', 'Identifying design problems.']}
        example={
          <>
            <SpindleTests />
            <Example title="Real-time example">
              <P>A company develops a new CNC machine spindle. Before starting mass production, engineers test spindle rotation speed, temperature during operation, vibration levels, load capacity, accuracy and bearing performance.</P>
              <P>If the spindle produces excessive vibration, engineers investigate and modify the design.</P>
            </Example>
          </>
        }
        role="Helps maintain prototype information, test reports, design changes, and product validation records."
      />
    ),
    takeaway: 'Stage 3 builds and tests prototypes so problems are fixed before mass production.',
  },
  '6.4': {
    body: () => (
      <StageBlock
        idx={3}
        intro={<Def term="Stage 4">Once the design has been validated and released, the company begins manufacturing the product. This stage converts engineering designs into physical products.</Def>}
        activities={['Material procurement.', 'Production planning.', 'Machining.', 'Fabrication.', 'Assembly.', 'Quality inspection.', 'Packaging.']}
        example={<Sequence title="Real-time example · manufacturing a CNC machine" items={MFG_STEPS} cols={2} />}
        role="Helps provide manufacturing teams with approved engineering drawings, BOM information, specifications, and production-related documents."
      />
    ),
    takeaway: 'Stage 4 turns validated, released designs into physical products — guided by approved drawings and BOMs.',
  },
  '6.5': {
    body: () => (
      <StageBlock
        idx={4}
        intro={
          <>
            <P>After manufacturing, the product is delivered to customers. However, product management does not end after selling the product.</P>
            <Def>Companies must continue providing technical support, maintenance, spare parts, and service information.</Def>
          </>
        }
        activities={['Product delivery.', 'Customer installation.', 'Technical support.', 'Preventive maintenance.', 'Spare parts management.', 'Warranty management.', 'Product performance monitoring.']}
        example={
          <>
            <Sequence title="Real-time example · a CNC machine in service" items={SERVICE_STEPS} ms={1600} />
          </>
        }
        role="Can connect service information, maintenance documentation, product configuration, and engineering records."
      />
    ),
    takeaway: 'Stage 5: product management continues after the sale — and service findings can feed future design improvements.',
  },
  '6.6': {
    body: () => (
      <StageBlock
        idx={5}
        intro={<Def term="Stage 6">Every product eventually reaches the end of its useful life. At this stage, the company plans how the product will be discontinued, recycled, reused, or safely disposed of.</Def>}
        activities={['Product discontinuation.', 'Spare parts planning.', 'Material recycling.', 'Component reuse.', 'Environmental management.', 'Safe disposal.']}
        example={
          <>
            <EndOfLife />
            <Example title="Real-time example">
              <P>
                An old CNC machine is no longer suitable for production. The company removes reusable motors, electronic components, and mechanical parts. Metal components are sent for recycling, while electronic waste is handled through
                appropriate disposal processes.
              </P>
            </Example>
          </>
        }
        role="Helps maintain product records, material information, service history, and end-of-life documentation."
      />
    ),
    takeaway: 'Stage 6 plans discontinuation, reuse, recycling and safe disposal at the end of a product’s useful life.',
  },

  /* ═════════ Chapter 7 ═════════ */
  '7.1': {
    body: () => (
      <>
        <Key label="Why design matters">Product design is one of the most important stages in PLM because decisions made during design affect manufacturing cost, product quality, performance, and maintenance.</Key>
        <Def term="Design requirements">Design requirements define what a product must achieve.</Def>
        <Label>They may include</Label>
        <IconCards
          cols={4}
          items={[
            { icon: Ruler, title: 'Product dimensions' },
            { icon: Box, title: 'Material requirements' },
            { icon: Weight, title: 'Load capacity' },
            { icon: Thermometer, title: 'Operating temperature' },
            { icon: BarChart3, title: 'Product weight' },
            { icon: ShieldCheck, title: 'Safety requirements' },
            { icon: DollarSign, title: 'Manufacturing cost' },
          ]}
        />
      </>
    ),
    aside: () => (
      <Example title="Example · mechanical bracket">
        <P>A company wants to develop a bracket for supporting a machine assembly. The design requirements are:</P>
        <Table
          head={['Parameter', 'Requirement']}
          rows={[
            ['Material', 'Mild Steel'],
            ['Thickness', '8 mm'],
            ['Maximum load', '500 N'],
            ['Manufacturing process', 'Laser cutting and bending'],
            ['Surface finish', 'Powder coating'],
            ['Application', 'Machine mounting'],
          ]}
        />
        <P>These requirements are used by the design engineer to develop the component.</P>
      </Example>
    ),
    takeaway: 'Design requirements define what the product must achieve — the engineer designs to them.',
  },
  '7.2': {
    body: () => (
      <>
        <div className="grid gap-3 sm:grid-cols-2">
          <Def term="2D drawing">2D drawings communicate engineering information using dimensions, views, tolerances, and technical specifications.</Def>
          <Def term="3D modelling">3D modelling creates a three-dimensional representation of the product.</Def>
        </div>
        <TwoDThreeD />
        <Key label="PLM's role">PLM helps manage both types of engineering information.</Key>
      </>
    ),
    takeaway: '2D drawings carry dimensions, views and tolerances; 3D models carry the geometry — PLM manages both.',
  },
  '7.3': {
    body: () => (
      <>
        <Def term="Design validation">Design validation checks whether the developed product satisfies the intended customer requirements.</Def>
        <BracketLoad title="Validating a bracket designed for a 500 N load" />
        <ValidationLoop />
        <Example>
          <P>A bracket is designed to support a 500 N load. The engineering team performs simulation and physical testing to check whether the bracket can safely perform its intended function.</P>
          <P>If the bracket bends excessively, the design may need modification.</P>
        </Example>
      </>
    ),
    takeaway: 'Validation (simulation and physical testing) proves the design meets its requirements — or shows it needs modification.',
  },
  '7.4': {
    body: () => (
      <>
        <Def term="Design review">A design review is a formal examination of a product design by relevant team members.</Def>
        <DesignReview />
        <Example>
          <P>Before releasing a new machine assembly, the team reviews its dimensions, material, assembly method, manufacturing feasibility, and safety requirements.</P>
        </Example>
        <Key label="PLM's role">PLM can manage review comments, approvals, and related documents.</Key>
      </>
    ),
    takeaway: 'A formal design review by the relevant team checks a design before release; PLM manages its comments, approvals and documents.',
  },
};
