import { getLimaDayRangeUtc, getTodayInLima } from './timezone.helper';

describe('timezone.helper — America/Lima (UTC-5, sin DST)', () => {
  it('2026-12-11 en Lima es 05:00Z a 05:00Z del día siguiente', () => {
    const { start, endExclusive } = getLimaDayRangeUtc('2026-12-11');
    expect(start.toISOString()).toBe('2026-12-11T05:00:00.000Z');
    expect(endExclusive.toISOString()).toBe('2026-12-12T05:00:00.000Z');
  });

  it('una venta a las 23:59:59 del 10 en Lima queda fuera del 11', () => {
    const { start } = getLimaDayRangeUtc('2026-12-11');
    expect(new Date('2026-12-11T04:59:59.999Z').getTime()).toBeLessThan(start.getTime());
  });

  it('una venta a las 23:59:59 del 11 en Lima queda dentro del 11', () => {
    const { endExclusive } = getLimaDayRangeUtc('2026-12-11');
    expect(new Date('2026-12-12T04:59:59.999Z').getTime()).toBeLessThan(endExclusive.getTime());
  });

  it('rechaza fechas inválidas', () => {
    expect(() => getLimaDayRangeUtc('2026-02-30')).toThrow();
    expect(() => getLimaDayRangeUtc('11-12-2026')).toThrow();
  });

  it('getTodayInLima devuelve YYYY-MM-DD', () => {
    expect(getTodayInLima()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
