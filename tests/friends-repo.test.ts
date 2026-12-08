import { afterEach, describe, expect, it } from "vitest";
import type { Db } from "../src/lib/db/client.ts";
import {
  acceptFriendRequest,
  blockUser,
  countReceivedRequests,
  exportFriends,
  FriendError,
  listBlocked,
  listFriends,
  listReceivedRequests,
  listSentRequests,
  matchesTogether,
  relationWith,
  removeFriendship,
  sendFriendRequest,
  unblockUser,
} from "../src/lib/repo/friends.ts";
import { adminFriendStats, recentFans } from "../src/lib/repo/admin.ts";
import { ENGINES } from "./engines.ts";

/** ana (U), beto (Colo-Colo), caro (U) y dani (U). ana y beto fueron juntos a m0 y m1; ana y caro a m0. */
async function seed(open: () => Promise<Db>): Promise<{ db: Db; id: Record<string, number> }> {
  const db = await open();
  await db.exec(`
    INSERT INTO competitions VALUES ('primera-division', 'Primera División', 'liga', 1);
    INSERT INTO teams (id, name, short_name) VALUES ('colo-colo', 'Colo-Colo', 'Colo-Colo'),
      ('universidad-de-chile', 'Universidad de Chile', 'U. de Chile');
  `);
  for (const [i, d] of ["2024-03-10", "2024-04-10", "2024-05-10", "2999-01-01"].entries()) {
    await db.run(
      `INSERT INTO matches (id, date, season, competition_id, home_team_id, away_team_id, home_goals, away_goals, source)
       VALUES (?, ?, 2024, 'primera-division', 'universidad-de-chile', 'colo-colo', 1, 0, 't')`,
      `m${i}`,
      d,
    );
  }
  const id: Record<string, number> = {};
  for (const [name, club] of [["ana", "universidad-de-chile"], ["beto", "colo-colo"], ["caro", "universidad-de-chile"], ["dani", "universidad-de-chile"]]) {
    await db.run("INSERT INTO users (username, email, password_hash, club_id, is_public) VALUES (?, ?, 'x', ?, 1)", name, `${name}@x.cl`, club);
    id[name] = Number((await db.get("SELECT id FROM users WHERE username = ?", name))!.id);
  }
  const att: [string, string][] = [["ana", "m0"], ["ana", "m1"], ["ana", "m3"], ["beto", "m0"], ["beto", "m1"], ["beto", "m3"], ["caro", "m0"], ["caro", "m2"]];
  for (const [u, m] of att) await db.run("INSERT INTO attendances (user_id, match_id) VALUES (?, ?)", id[u], m);
  return { db, id };
}

describe.each(ENGINES)("amigos: %s", (_name, open) => {
  let db: Db;
  afterEach(async () => db?.close());

  it("solicitud, aceptar y partidos juntos (sin contar los que no se juegan)", async () => {
    const s = await seed(open);
    db = s.db;
    const { ana, beto } = s.id;
    expect(await sendFriendRequest(db, ana, "@BETO")).toEqual({ result: "sent", username: "beto" });
    expect(await relationWith(db, ana, beto)).toBe("sent");
    expect(await relationWith(db, beto, ana)).toBe("received");
    expect(await countReceivedRequests(db, beto)).toBe(1);
    const req = await listReceivedRequests(db, beto);
    expect(req.map((r) => [r.username, r.together])).toEqual([["ana", 2]]);
    expect((await listSentRequests(db, ana)).map((r) => r.username)).toEqual(["beto"]);
    // aún no son amigos: no se ven los partidos juntos
    expect(await matchesTogether(db, ana, beto)).toBeNull();
    await acceptFriendRequest(db, beto, ana);
    expect(await relationWith(db, ana, beto)).toBe("friends");
    const [f] = await listFriends(db, ana);
    expect([f.username, f.together, f.marked, f.lastTogether, f.team.shortName]).toEqual(["beto", 2, 2, "2024-04-10", "Colo-Colo"]);
    expect((await matchesTogether(db, beto, ana))!.map((m) => m.id)).toEqual(["m1", "m0"]);
    expect(await countReceivedRequests(db, beto)).toBe(0);
  });

  it("si los dos se envían solicitud quedan como amigos; errores claros", async () => {
    const s = await seed(open);
    db = s.db;
    const { ana, caro } = s.id;
    await sendFriendRequest(db, caro, "ana");
    await expect(sendFriendRequest(db, caro, "ana")).rejects.toThrow(/Ya le enviaste/);
    expect((await sendFriendRequest(db, ana, "caro")).result).toBe("accepted");
    await expect(sendFriendRequest(db, ana, "caro")).rejects.toThrow(/Ya eres amigo/);
    await expect(sendFriendRequest(db, ana, "ana")).rejects.toThrow(FriendError);
    await expect(sendFriendRequest(db, ana, "nadie")).rejects.toThrow(/No encontramos/);
  });

  it("ordena por partidos juntos y luego por nombre; eliminar borra la amistad", async () => {
    const s = await seed(open);
    db = s.db;
    const { ana, beto, caro, dani } = s.id;
    for (const from of [dani, caro, beto]) {
      await sendFriendRequest(db, from, "ana");
      await acceptFriendRequest(db, ana, from);
    }
    expect((await listFriends(db, ana)).map((f) => [f.username, f.together])).toEqual([["beto", 2], ["caro", 1], ["dani", 0]]);
    await removeFriendship(db, ana, caro);
    expect((await listFriends(db, ana)).map((f) => f.username)).toEqual(["beto", "dani"]);
    expect((await listFriends(db, caro)).length).toBe(0);
  });

  it("bloquear borra la amistad y frena nuevas solicitudes", async () => {
    const s = await seed(open);
    db = s.db;
    const { ana, beto } = s.id;
    await sendFriendRequest(db, beto, "ana");
    await blockUser(db, ana, beto);
    expect(await countReceivedRequests(db, ana)).toBe(0);
    expect(await relationWith(db, ana, beto)).toBe("blocked");
    await expect(sendFriendRequest(db, beto, "ana")).rejects.toThrow(/No puedes enviarle/);
    await expect(sendFriendRequest(db, ana, "beto")).rejects.toThrow(/Tienes bloqueado/);
    expect((await listBlocked(db, ana)).map((b) => b.username)).toEqual(["beto"]);
    await unblockUser(db, ana, beto);
    expect((await sendFriendRequest(db, beto, "ana")).result).toBe("sent");
  });

  it("aceptar una solicitud que no existe falla; la exportación incluye amigos y bloqueos", async () => {
    const s = await seed(open);
    db = s.db;
    const { ana, beto } = s.id;
    await expect(acceptFriendRequest(db, ana, beto)).rejects.toThrow(/ya no existe/);
    await sendFriendRequest(db, beto, "ana");
    await acceptFriendRequest(db, ana, beto);
    await sendFriendRequest(db, ana, "caro");
    await blockUser(db, ana, s.id.dani);
    const e = await exportFriends(db, ana);
    expect(e.friends.map((f) => [f.username, f.matchesTogether])).toEqual([["beto", 2]]);
    expect(e.requestsSent.map((r) => r.username)).toEqual(["caro"]);
    expect(e.blocked).toEqual(["dani"]);
    // borrar una cuenta borra sus amistades
    await db.run("DELETE FROM users WHERE id = ?", beto);
    expect(await listFriends(db, ana)).toEqual([]);
  });

  it("panel de admin: cifras de la red de amigos", async () => {
    const s = await seed(open);
    db = s.db;
    const { ana, beto, caro, dani } = s.id;
    for (const from of [beto, caro]) {
      await sendFriendRequest(db, from, "ana");
      await acceptFriendRequest(db, ana, from);
    }
    await sendFriendRequest(db, dani, "beto");
    await blockUser(db, caro, dani);
    const st = await adminFriendStats(db);
    expect([st.friendships, st.pending, st.fans, st.fansWithFriends, st.maxFriends, st.blocks]).toEqual([2, 1, 3, 3, 2, 1]); // dani no cuenta: cuenta nueva sin partidos marcados
    expect(st.avgFriends).toBeCloseTo(4 / 3);
    expect(st.withMatchTogether).toBe(2); // ana-beto (m0, m1) y ana-caro (m0)
    expect(st.crossClub).toBe(1); // ana (U) y beto (Colo-Colo)
    expect(st.friendshipsLast7Days).toBe(2);
    expect(st.distribution.map((b) => b.fans)).toEqual([0, 2, 1, 0, 0]); // beto y caro 1; ana 2
    expect(st.top[0]).toEqual({ username: "ana", clubName: "Universidad de Chile", friends: 2 });
    expect((await recentFans(db)).find((f) => f.username === "ana")!.friends).toBe(2);
  });
});
