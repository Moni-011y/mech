import { useCallback, useState } from 'react';

export interface ToleranceValues {
  nominal: number;
  upper: number; // positive upper deviation magnitude (+)
  lower: number; // positive lower deviation magnitude (−)
}

export interface ToleranceResult {
  maxLimit: number;
  minLimit: number;
  total: number;
}

export function calcTolerance(v: ToleranceValues): ToleranceResult {
  const round = (n: number) => Math.round(n * 1e6) / 1e6;
  return {
    maxLimit: round(v.nominal + v.upper),
    minLimit: round(v.nominal - v.lower),
    total: round(v.upper + v.lower),
  };
}

// 2 decimals minimum, up to 3 (e.g. 50 → "50.00", 0.025 → "0.025")
export function fmt(v: number): string {
  let s = (Math.round(v * 1000) / 1000).toFixed(3);
  if (s.endsWith('0')) s = s.slice(0, -1);
  return s;
}

export type ToleranceField = 'nominal' | 'upper' | 'lower';

// shared state for the editable nominal / upper / lower values — the text inputs hold raw
// strings while typing; `values` only changes when the typed input is a valid number
export function useToleranceInputs(initial: ToleranceValues, equalByDefault = false) {
  const [values, setValues] = useState<ToleranceValues>(initial);
  const [inputs, setInputs] = useState({
    nominal: String(initial.nominal),
    upper: String(initial.upper),
    lower: String(initial.lower),
  });
  const [keepEqual, setKeepEqualState] = useState(equalByDefault);
  const [error, setError] = useState<string | null>(null);

  const setField = useCallback(
    (field: ToleranceField, raw: string) => {
      const n = parseFloat(raw);
      setInputs((prev) => {
        const next = { ...prev, [field]: raw };
        if (keepEqual && field !== 'nominal') {
          next.upper = raw;
          next.lower = raw;
        }
        return next;
      });
      if (raw.trim() === '' || Number.isNaN(n)) {
        setError('Enter a valid number.');
        return;
      }
      if (field === 'nominal' ? n <= 0 : n < 0) {
        setError(field === 'nominal' ? 'Nominal dimension must be greater than 0.' : 'Deviation values cannot be negative.');
        return;
      }
      setError(null);
      setValues((prev) => {
        if (keepEqual && field !== 'nominal') return { ...prev, upper: n, lower: n };
        return { ...prev, [field]: n };
      });
    },
    [keepEqual],
  );

  const setKeepEqual = useCallback(
    (on: boolean) => {
      setKeepEqualState(on);
      if (on) {
        // snap the lower deviation to the upper one
        setValues((prev) => ({ ...prev, lower: prev.upper }));
        setInputs((prev) => ({ ...prev, lower: prev.upper }));
        setError(null);
      }
    },
    [],
  );

  const reset = useCallback(() => {
    setValues(initial);
    setInputs({ nominal: String(initial.nominal), upper: String(initial.upper), lower: String(initial.lower) });
    setKeepEqualState(equalByDefault);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { values, inputs, setField, keepEqual, setKeepEqual, error, reset };
}
