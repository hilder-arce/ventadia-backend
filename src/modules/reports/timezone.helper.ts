/**
 * Zona horaria — America/Lima (UTC-5 fijo, sin horario de verano).
 *
 * REGLA OBLIGATORIA:
 * - soldAt se guarda en UTC (new Date()).
 * - El reporte diario recibe date=YYYY-MM-DD en Lima y filtra soldAt
 *   en UTC desde las 00:00:00.000 de Lima hasta las 00:00:00.000 del
 *   día siguiente en Lima (fin exclusivo).
 * - NUNCA se usa la zona horaria local del servidor.
 *
 * Lima es UTC-5 todo el año, por eso:
 *   inicio UTC = Date.UTC(año, mes-1, día, 5, 0, 0, 0)
 *   fin UTC    = Date.UTC(año, mes-1, día+1, 5, 0, 0, 0)
 *
 * Ejemplo mental (test):
 *   date = '2026-12-11'
 *   inicio = Date.UTC(2026, 11, 11, 5, 0, 0, 0)  -> 2026-12-11T05:00:00.000Z
 *            que es 2026-12-11 00:00:00 en Lima.
 *   fin    = Date.UTC(2026, 11, 12, 5, 0, 0, 0)  -> 2026-12-12T05:00:00.000Z
 *            que es 2026-12-12 00:00:00 en Lima.
 *   Una venta con soldAt 2026-12-11T04:59:59.999Z (23:59:59 del 10 en Lima)
 *   queda FUERA. Una con 2026-12-11T05:00:00.000Z queda DENTRO.
 *   Una con 2026-12-12T04:59:59.999Z (23:59:59 del 11 en Lima) queda DENTRO.
 *   Una con 2026-12-12T05:00:00.000Z queda FUERA.
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function assertValidDateString(date: string): void {
  const match = DATE_RE.exec(date);
  if (!match) {
    throw new Error('La fecha debe tener el formato YYYY-MM-DD');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw new Error('La fecha no es una fecha válida');
  }
}

export function getLimaDayRangeUtc(date: string): { start: Date; endExclusive: Date } {
  assertValidDateString(date);
  const [, y, m, d] = DATE_RE.exec(date) as RegExpExecArray;
  const year = Number(y);
  const month = Number(m);
  const day = Number(d);
  return {
    start: new Date(Date.UTC(year, month - 1, day, 5, 0, 0, 0)),
    endExclusive: new Date(Date.UTC(year, month - 1, day + 1, 5, 0, 0, 0)),
  };
}

/** Fecha de hoy en Lima, formato YYYY-MM-DD, calculada desde UTC. */
export function getTodayInLima(): string {
  const limaNow = new Date(Date.now() - 5 * 60 * 60 * 1000);
  return limaNow.toISOString().slice(0, 10);
}
