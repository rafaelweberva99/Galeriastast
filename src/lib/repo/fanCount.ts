/**
 * Quién cuenta como hincha en los conteos (admin, Comunidad, fichas de club, aviso de hincha nuevo).
 * Las cuentas creadas antes del corte cuentan todas (decisión del 2 dic 2026); desde el corte, solo
 * cuentan quienes terminaron la cuenta marcando al menos 1 partido.
 */
export const FAN_COUNT_CUTOFF = "2026-12-02 23:00:00";

/** Condición SQL sobre el alias de la tabla users (fechas guardadas como texto 'YYYY-MM-DD HH:MM:SS' en UTC). */
export const countedFan = (alias = "u") =>
  `(${alias}.created_at < '${FAN_COUNT_CUTOFF}' OR EXISTS (SELECT 1 FROM attendances ax WHERE ax.user_id = ${alias}.id))`;
