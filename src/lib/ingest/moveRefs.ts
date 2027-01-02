import type { Db } from "../db/client.ts";

// Cuando un partido cambia de código (reprogramado, club renombrado, corrección de fecha o de localía), lo que los hinchas
// guardaron en él pasa al código nuevo: asistencias y notas. Si el hincha ya tenía una en el partido nuevo, se conserva esa.
// El partido destino ya debe existir. Después de esto el partido antiguo se puede borrar sin romper las llaves foráneas.
export async function moveMatchRefs(tx: Db, fromId: string, toId: string): Promise<void> {
  for (const table of ["attendances", "match_notes"]) {
    await tx.run(
      `UPDATE ${table} SET match_id = ? WHERE match_id = ? AND user_id NOT IN (SELECT user_id FROM ${table} WHERE match_id = ?)`,
      toId,
      fromId,
      toId,
    );
    await tx.run(`DELETE FROM ${table} WHERE match_id = ?`, fromId);
  }
  await tx.run("UPDATE goals SET match_id = ? WHERE match_id = ?", toId, fromId);
}
