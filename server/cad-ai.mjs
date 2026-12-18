// Local helper: reads an uploaded engineering drawing with Claude and returns a parametric part list.
// Run:  $env:ANTHROPIC_API_KEY="sk-ant-..." ; node server/cad-ai.mjs     (key is read from the environment only)
// Binds to 127.0.0.1. The drawing is sent to Anthropic's API; nothing is stored.
import http from 'node:http';

const PORT = Number(process.env.CAD_AI_PORT || 5190);
const MODEL = process.env.CAD_AI_MODEL || 'claude-opus-5-5';
const MAX_BYTES = 14 * 1024 * 1024; // request body (base64)
const MIME = { 'application/pdf': 'document', 'image/png': 'image', 'image/jpeg': 'image', 'image/webp': 'image' };

const SYSTEM = `You convert mechanical engineering drawings into a simple parametric 3D description.
Rules:
- Units are millimetres. Z is up. Use the drawing's printed dimensions; scale from them. If a dimension is missing, estimate it and say so in "assumptions".
- For an assembly drawing, output each distinct physical part (repeat quantities as separate parts) positioned where it sits in the assembly.
- Use ONLY these shapes: "box" (size [x,y,z], centre), "cylinder" (axis x|y|z, diameter, length, optional boreDiameter, centre), "prism" (closed polygon [[x,y],...] in the XY plane extruded along Z by thickness, optional round holes, centre = position of the polygon origin at mid-thickness).
- Approximate threads, fillets, chamfers, knurls and fine detail by plain shapes. Do not invent parts that are not in the drawing.
- At most 40 parts. Part names short, taken from the drawing's part list when present.
Always answer by calling the submit_model tool.`;

const TOOL = {
  name: 'submit_model',
  description: 'Submit the parametric model.',
  input_schema: {
    type: 'object',
    required: ['name', 'parts'],
    properties: {
      name: { type: 'string' },
      assumptions: { type: 'array', items: { type: 'string' } },
      parts: {
        type: 'array',
        items: {
          type: 'object',
          required: ['name', 'shape', 'center'],
          properties: {
            name: { type: 'string' },
            shape: { type: 'string', enum: ['box', 'cylinder', 'prism'] },
            center: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 },
            size: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 },
            axis: { type: 'string', enum: ['x', 'y', 'z'] },
            diameter: { type: 'number' },
            length: { type: 'number' },
            boreDiameter: { type: 'number' },
            polygon: { type: 'array', items: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 } },
            thickness: { type: 'number' },
            holes: { type: 'array', items: { type: 'object', required: ['x', 'y', 'd'], properties: { x: { type: 'number' }, y: { type: 'number' }, d: { type: 'number' } } } },
          },
        },
      },
    },
  },
};

const send = (res, code, obj) => {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
};

http
  .createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/api/analyze') return send(res, 404, { error: 'Not found' });
    if (!process.env.ANTHROPIC_API_KEY) return send(res, 500, { error: 'ANTHROPIC_API_KEY is not set on the server.' });
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BYTES) {
        send(res, 413, { error: 'File too large (max about 10 MB).' });
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', async () => {
      if (res.writableEnded) return;
      try {
        const { mime, data } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        const kind = MIME[mime];
        if (!kind || typeof data !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(data)) return send(res, 400, { error: 'Unsupported file. Use PDF, PNG, JPG or WEBP.' });
        const block = { type: kind, source: { type: 'base64', media_type: mime, data } };
        const r = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
          body: JSON.stringify({
            model: MODEL,
            max_tokens: 16000,
            system: SYSTEM,
            tools: [TOOL],
            tool_choice: { type: 'tool', name: 'submit_model' },
            messages: [{ role: 'user', content: [block, { type: 'text', text: 'Build the parametric model of this drawing.' }] }],
          }),
          signal: AbortSignal.timeout(240000),
        });
        const j = await r.json();
        if (!r.ok) return send(res, 502, { error: `AI service error: ${j?.error?.message || r.status}` });
        const tu = (j.content || []).find((c) => c.type === 'tool_use');
        if (!tu) return send(res, 502, { error: 'The AI did not return a model.' });
        send(res, 200, tu.input);
      } catch (e) {
        send(res, 500, { error: `Analysis failed: ${e.message}` });
      }
    });
  })
  .listen(PORT, '127.0.0.1', () => console.log(`cad-ai listening on http://127.0.0.1:${PORT}`));
