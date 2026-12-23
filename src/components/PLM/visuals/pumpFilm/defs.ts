import { camPath, orbitKeys, type StageDef } from './core';

/* Timing, narration beats and camera paths of the six stages. The scene layouts in ./stages use the same coordinates,
   so this file is small and loads with the player while each scene module loads lazily. */

export const STAGE_TEXT = [
  'Every product begins with an idea. Engineers identify customer requirements, define product specifications and develop the initial water pump concept.',
  'Engineers develop detailed CAD models, select materials and design individual components before creating the complete product assembly.',
  'The prototype undergoes performance, pressure, leakage and reliability testing. Engineers analyse the results and improve the design.',
  'Once the design is approved, the company manufactures individual components, assembles the water pump and performs final quality inspections before mass production.',
  'After manufacturing, products reach customers. PLM continues through installation, operation, maintenance, customer feedback and service management.',
  'When the product reaches the end of its useful life, components and materials are recovered, reused or recycled to reduce environmental impact.',
];

/* ── 1 · Idea & concept: design studio, drafting desk at (-1.6, 0, -0.6), hologram table at (0.8, 0, 0) ── */
export const IDEA: StageDef = {
  duration: 20,
  bg: '#04070d',
  beats: [
    { t: 0, title: 'The design studio', text: 'An engineer arrives at the dark design studio with a customer need: a low-cost, energy-efficient water pump.' },
    { t: 4.6, title: 'First hand sketches', text: 'Requirements become a hand sketch: flow 40 m³/h, head 32 m, efficiency of at least 78 %.' },
    { t: 9.2, title: 'From 2D to 3D', text: 'The sketch lifts off the paper and becomes a holographic concept of the pump.' },
    { t: 12.8, title: 'Preliminary 3D model', text: 'A first solid model takes shape, surrounded by the specifications it has to meet.' },
    { t: 16.4, title: 'Concept defined', text: 'The concept and its requirements are agreed. This is the starting point for detailed design.' },
  ],
  cam: camPath([
    [
      { t: 0, p: [3.8, 1.5, 4.8], q: [-1.6, 1.0, 0.4] },
      { t: 4.6, p: [2.3, 1.45, 3.5], q: [-1.4, 1.0, 0] },
    ],
    [
      { t: 4.6, p: [-2.5, 1.7, 0.5], q: [-1.6, 0.86, -0.45], fov: 38 },
      { t: 9.2, p: [-2.28, 1.55, 0.22], q: [-1.6, 0.86, -0.5], fov: 32 },
    ],
    [
      { t: 9.2, p: [1.2, 1.55, 3.3], q: [-0.4, 1.0, -0.1] },
      { t: 12.8, p: [1.9, 1.6, 2.7], q: [0.6, 1.22, 0] },
    ],
    orbitKeys(12.8, 20, [0.8, 1.3, 0], 2.15, 0.3, 0.45, 2.35, 6),
  ]),
};

/* ── 2 · Product design: CAD space, pump set centred on the origin ── */
export const DESIGN: StageDef = {
  duration: 20,
  bg: '#060d1c',
  beats: [
    { t: 0, title: 'Detailed CAD model', text: 'Each component is modelled in CAD: base, bearing frame, bearings, shaft and mechanical seal.' },
    { t: 4.4, title: 'Building the assembly', text: 'Impeller, volute casing, suction cover, coupling and motor are added to complete the assembly.' },
    { t: 8.6, title: 'Exploded view', text: 'The exploded view shows every part, its material and how the parts fit together.' },
    { t: 12.4, title: 'Inside the pump', text: 'A section cut reveals the internal structure: impeller vanes, seal, bearings and shaft.' },
    { t: 16, title: 'Engineering design complete', text: 'Dimensions and tolerances are added and the design is released as Revision A.' },
  ],
  cam: camPath([
    orbitKeys(0, 8.6, [0, 0.62, 0], 5.6, 1.7, 0.95, 0.25, 5),
    [
      { t: 8.6, p: [0, 2.3, 8.6], q: [-0.2, 0.7, 0] },
      { t: 12.4, p: [0.6, 2.0, 7.6], q: [-0.2, 0.7, 0] },
    ],
    [
      { t: 12.4, p: [3.1, 1.55, 3.0], q: [0.6, 0.75, 0], fov: 30 },
      { t: 16, p: [2.4, 1.3, 2.6], q: [0.7, 0.75, 0], fov: 30 },
    ],
    [
      { t: 16, p: [3.9, 1.4, 3.9], q: [-0.2, 0.7, 0] },
      { t: 20, p: [-3.2, 2.1, 5.2], q: [-0.2, 0.65, 0] },
    ],
  ]),
};

/* ── 3 · Development & testing: lab, prototype on a test bench (pump set at x 0.3, y 0.75, scale 0.55) ── */
export const TEST: StageDef = {
  duration: 22,
  bg: '#070b12',
  beats: [
    { t: 0, title: 'Test laboratory', text: 'The first physical prototype is mounted on a test bench and the closed water loop is primed.' },
    { t: 4, title: 'Impeller in action', text: 'The motor starts. Through a cutaway the impeller throws water outwards into the volute.' },
    { t: 8, title: 'Measuring performance', text: 'Pressure, flow rate and temperature are recorded to plot the pump curve.' },
    { t: 11, title: 'Leak detected', text: 'Under high pressure the shaft seal starts to leak. The test is stopped automatically.' },
    { t: 14.5, title: 'Analyse and improve', text: 'Engineers analyse the data and raise a design change: an upgraded mechanical seal.' },
    { t: 18.5, title: 'Re-test passed', text: 'The improved prototype passes performance, pressure and leakage tests.' },
  ],
  cam: camPath([
    [
      { t: 0, p: [5.4, 2.7, 5.6], q: [0.4, 1.0, 0] },
      { t: 4, p: [4.3, 2.25, 4.5], q: [0.6, 1.1, 0] },
    ],
    [
      { t: 4, p: [1.45, 1.5, 1.35], q: [0.62, 1.14, 0], fov: 28 },
      { t: 8, p: [1.15, 1.4, 1.1], q: [0.62, 1.14, 0], fov: 24 },
    ],
    [
      { t: 8, p: [0.95, 2.05, 0.95], q: [0.75, 1.85, -0.2], fov: 30 },
      { t: 11, p: [1.75, 2.05, 1.0], q: [1.3, 1.95, -0.27], fov: 30 },
    ],
    [
      { t: 11, p: [1.7, 1.6, 1.95], q: [0.4, 1.15, 0] },
      { t: 14.5, p: [1.15, 1.45, 1.6], q: [0.45, 1.1, 0] },
    ],
    [
      { t: 14.5, p: [-1.0, 1.8, 3.6], q: [-2.0, 1.2, 1.4] },
      { t: 16.3, p: [-0.75, 1.75, 3.35], q: [-1.9, 1.2, 1.4] },
    ],
    [
      { t: 16.3, p: [1.15, 1.42, 0.95], q: [0.45, 1.16, 0], fov: 26 },
      { t: 18.5, p: [0.92, 1.36, 0.8], q: [0.45, 1.16, 0], fov: 23 },
    ],
    [
      { t: 18.5, p: [-2.3, 2.3, 4.7], q: [0.5, 1.1, 0] },
      { t: 22, p: [3.9, 2.6, 5.1], q: [0.6, 1.1, 0] },
    ],
  ]),
};

/* ── 4 · Manufacturing: factory hall along x; stations raw −15, CNC −10, casting −4.5, CMM 0.5, assembly 5.5, QC 10 ── */
export const MANUFACTURE: StageDef = {
  duration: 30,
  bg: '#0b0f14',
  tags: [
    { t0: 6.6, t1: 9.8, text: 'Slow motion' },
    { t0: 17.8, t1: 22.2, text: 'Slow motion' },
  ],
  beats: [
    { t: 0, title: '1 · Raw material', text: 'Steel billets and bar stock are prepared and moved to the machining cell.' },
    { t: 4.6, title: '2 · CNC machining', text: 'A CNC turning centre machines the pump shaft from bar stock (slow motion).' },
    { t: 10.2, title: '3 · Casting & finishing', text: 'Molten iron is poured into a sand mould to form the volute casing, then fettled by a robot.' },
    { t: 14.4, title: '4 · Component inspection', text: 'A coordinate measuring machine checks critical dimensions against the drawing tolerances.' },
    { t: 17.2, title: '5 · Assembly', text: 'Technicians assemble shaft, bearings, seal, impeller, casing and motor (slow motion).' },
    { t: 22.6, title: '6 · Quality inspection', text: 'Every pump is run on a final test stand. Pass: it gets its serial number and test certificate.' },
    { t: 25.6, title: '7 · Mass production', text: 'Approved pumps flow off the line in volume on the main conveyor.' },
  ],
  cam: camPath([
    [
      { t: 0, p: [-12.6, 2.4, 4.6], q: [-15, 0.9, -0.2] },
      { t: 3.4, p: [-13.4, 1.9, 3.4], q: [-14.6, 0.9, 0] },
      { t: 5.0, p: [-9.0, 1.9, 3.6], q: [-10.0, 1.1, 0] },
      { t: 6.6, p: [-8.7, 1.95, 2.7], q: [-10.1, 1.0, -0.1], fov: 32 },
      { t: 9.6, p: [-9.0, 1.75, 2.2], q: [-10.15, 1.02, -0.1], fov: 30 },
      { t: 11.2, p: [-3.0, 2.3, 3.6], q: [-4.5, 0.9, 0], fov: 32 },
      { t: 13.6, p: [-3.6, 1.75, 2.75], q: [-4.6, 0.9, 0] },
      { t: 15.0, p: [2.4, 2.3, 3.0], q: [0.5, 1.35, 0] },
      { t: 17.2, p: [1.9, 2.05, 2.5], q: [0.5, 1.35, 0], fov: 30 },
    ],
    [
      { t: 17.2, p: [7.6, 2.1, 3.1], q: [5.5, 1.0, -0.2], fov: 32 },
      { t: 22.6, p: [6.7, 1.8, 2.5], q: [5.5, 1.0, -0.2], fov: 30 },
      { t: 24.0, p: [11.4, 1.6, 2.3], q: [10, 0.85, 0], fov: 30 },
      { t: 25.6, p: [10.9, 1.42, 1.9], q: [10, 0.85, 0], fov: 30 },
    ],
    [
      { t: 25.6, p: [15.5, 5.2, 8.5], q: [2, 0.6, -2.5] },
      { t: 30, p: [4.5, 8.5, 11.5], q: [-3, 0.4, -2.8] },
    ],
  ]),
};

/* ── 5 · Sales & service: dock at origin, road at z 60, pump room centred at x −40 ── */
export const SERVICE: StageDef = {
  duration: 24,
  bg: '#0a0f16',
  beats: [
    { t: 0, title: 'Packing', text: 'Each finished pump is crated, wrapped and labelled for shipment.' },
    { t: 5, title: 'Dispatch', text: 'Crates are loaded onto the truck at the dispatch dock.' },
    { t: 8.6, title: 'Delivery', text: 'The pumps travel to the customer: a water utility’s pumping station.' },
    { t: 13, title: 'Installation', text: 'A technician lowers the pump onto its plinth, aligns it and connects the pipework.' },
    { t: 17.5, title: 'Operation', text: 'The pump goes into service, supplying water to the network.' },
    { t: 20, title: 'Maintenance & service record', text: 'During preventive maintenance a worn bearing is replaced and logged in the digital service history.' },
  ],
  cam: camPath([
    [
      { t: 0, p: [3.0, 2.3, 3.9], q: [-0.2, 0.6, 0] },
      { t: 5, p: [2.3, 1.95, 3.3], q: [-0.2, 0.65, 0] },
    ],
    [
      { t: 5, p: [0.8, 3.4, 8.6], q: [3.6, 1.0, 0] },
      { t: 8.6, p: [3.6, 3.0, 8.4], q: [5.0, 1.2, 0] },
    ],
    [
      { t: 8.6, p: [-16, 2.2, 73], q: [-8, 1.6, 61] },
      { t: 10.8, p: [2, 3.0, 75], q: [10, 1.6, 61] },
      { t: 13, p: [20, 4.2, 76], q: [30, 1.6, 61] },
    ],
    [
      { t: 13, p: [-36.2, 2.4, 3.6], q: [-39.8, 1.0, 0] },
      { t: 17.5, p: [-37.4, 1.45, 2.45], q: [-39.7, 0.6, 0] },
    ],
    [
      { t: 17.5, p: [-42.6, 2.2, 3.0], q: [-39.5, 1.0, -0.8] },
      { t: 20, p: [-41.8, 1.8, 2.6], q: [-39.5, 1.0, -1.0] },
    ],
    [
      { t: 20, p: [-39.55, 1.08, 1.25], q: [-40.05, 0.58, 0], fov: 28 },
      { t: 22.2, p: [-40.2, 0.98, 1.08], q: [-40.05, 0.58, 0], fov: 26 },
    ],
    [
      { t: 22.2, p: [-41.9, 1.3, -1.6], q: [-42.5, 1.2, -3.45], fov: 34 },
      { t: 24, p: [-42.15, 1.25, -1.95], q: [-42.5, 1.2, -3.45], fov: 34 },
    ],
  ]),
};

/* ── 6 · End of life: pump room at origin, disassembly workshop at x 30, recycling plant at x 60, rebirth at x 90 ── */
export const RECYCLE: StageDef = {
  duration: 22,
  bg: '#06090e',
  beats: [
    { t: 0, title: 'Removed from service', text: 'After many years of service the worn pump is isolated and lifted out of the pumping station.' },
    { t: 4, title: 'Safe disassembly', text: 'Technicians take the pump apart and sort every part by material.' },
    { t: 8, title: 'Material separation', text: 'Metal, copper alloys, plastic, rubber and electrical parts go to separate streams; good parts are recovered for reuse.' },
    { t: 11.5, title: 'Recycling the metal', text: 'Scrap metal is shredded, melted and cast into new ingots.' },
    { t: 17.5, title: 'A new cycle begins', text: 'The recovered material feeds the next product: the lifecycle starts again with a new idea.' },
  ],
  cam: camPath([
    [
      { t: 0, p: [-2.4, 1.9, 3.6], q: [0.3, 0.8, 0] },
      { t: 4, p: [-1.8, 2.3, 3.2], q: [0.3, 1.1, 0] },
    ],
    [
      { t: 4, p: [32.6, 2.2, 3.4], q: [30, 0.9, 0.3] },
      { t: 7.5, p: [32.2, 3.1, 4.8], q: [30, 0.85, 0.6] },
      { t: 11.5, p: [30.6, 3.4, 5.4], q: [30, 0.7, 0.9] },
    ],
    [
      { t: 11.5, p: [54.5, 4.6, 8.5], q: [59, 1.0, 0] },
      { t: 14.5, p: [59.5, 4.8, 9.2], q: [61.5, 1.0, 0] },
      { t: 17.5, p: [67.5, 3.6, 6.4], q: [64, 0.8, 0] },
    ],
    orbitKeys(17.5, 22, [90.5, 0.55, 0], 3.4, 0.6, -0.45, 0.65, 4),
  ]),
};

export const STAGE_DEFS: StageDef[] = [IDEA, DESIGN, TEST, MANUFACTURE, SERVICE, RECYCLE];
