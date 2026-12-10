import { AutoFilterForm } from "@/components/AutoFilterForm.tsx";
import { Paged } from "@/components/Paged.tsx";
import Link from "next/link";
import { clubIdentity } from "@/lib/clubTheme.ts";
import { Jersey } from "@/components/Jersey.tsx";
import { requireUser } from "@/lib/auth.ts";
import { getDb } from "@/lib/db/client.ts";
import { competitionsForClub, listAllClubMatches, seasonsForClub, upcomingClubMatches } from "@/lib/repo/matches.ts";
import { UpcomingMatches } from "@/components/UpcomingMatches.tsx";
import { getTeam, listClubs } from "@/lib/repo/teams.ts";
import { attendanceModes, getSecondClubId } from "@/lib/repo/users.ts";
import { notesForMatches } from "@/lib/repo/notes.ts";
import { notesEnabled } from "@/lib/notesCrypto.ts";
import { NoteButton } from "@/components/NoteButton.tsx";
import { goalsForMatches } from "@/lib/repo/goals.ts";
import { AttendanceToggle } from "@/components/AttendanceToggle.tsx";
import { MatchRow } from "@/components/MatchRow.tsx";
import { countMarked } from "@/lib/repo/onboarding.ts";

export type PartidosSearch = { temporada?: string; competicion?: string; rival?: string; solo?: string; club?: string; completar?: string };

const BASE = "/partidos";

/** Enlace a la misma pantalla con otros filtros (cada botón de filtro es un enlace: sin menús desplegables). */
function href(sp: PartidosSearch, change: Partial<PartidosSearch>): string {
  const next = { ...sp, ...change };
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(next)) if (v) q.set(k, v);
  const qs = q.toString();
  return qs ? `${BASE}?${qs}` : BASE;
}

function Chip({ to, active, children }: { to: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={to} scroll={false} className={`chip${active ? " is-on" : ""}`} aria-current={active ? "true" : undefined}>
      {children}
    </Link>
  );
}

/** Lista para marcar partidos: el club del hincha y su segundo club. */
export async function PartidosView({ sp }: { sp: PartidosSearch }) {
  const user = await requireUser();
  const db = await getDb();
  const secondId = await getSecondClubId(db, user.id);
  const showSecond = !!secondId && sp.club === "segundo";
  const club = (await getTeam(db, showSecond ? secondId : user.clubId))!;
  const mainTeam = showSecond ? await getTeam(db, user.clubId) : club;
  const secondTeam = secondId ? (showSecond ? club : await getTeam(db, secondId)) : null;
  const seasons = await seasonsForClub(db, club.id);
  const allYears = sp.temporada === "todas";
  const season = allYears ? undefined : Number(sp.temporada) || seasons[0];
  const modes = await attendanceModes(db, user.id);
  const today = new Date().toISOString().slice(0, 10);
  const competitions = await competitionsForClub(db, club.id);
  // Se filtra en memoria sobre la lista completa del club (cacheada): así cada vista no vuelve a pedir partidos a la base.
  const clubMatches = await listAllClubMatches(db, club.id);
  const rival = sp.rival || undefined;
  const comp = sp.competicion || undefined;
  let matches = clubMatches.filter(
    (m) =>
      (!season || m.season === season) &&
      (!comp || m.competitionId === comp) &&
      (!rival || m.homeTeamId === rival || m.awayTeamId === rival),
  );
  const myIds = new Set(clubMatches.filter((m) => modes.has(m.id)).map((m) => m.id));
  const onlyMine = sp.solo === "1";
  if (onlyMine) matches = matches.filter((m) => modes.has(m.id));
  const goals = await goalsForMatches(db, matches.map((m) => m.id));
  const notes = await notesForMatches(db, user.id, matches.map((m) => m.id));
  const upcoming = await upcomingClubMatches(db, club.id, today, 5);
  const rivals = (await listClubs(db)).filter((c) => c.id !== club.id).sort((a, b) => a.name.localeCompare(b.name, "es"));
  const rivalName = rivals.find((r) => r.id === sp.rival)?.name;
  const compName = competitions.find((c) => c.id === sp.competicion)?.name;
  const hasFilters = !!(sp.competicion || sp.rival || onlyMine || allYears || (sp.temporada && Number(sp.temporada) !== seasons[0]));
  const clean: PartidosSearch = showSecond ? { club: "segundo" } : {};
  // La cuenta queda terminada con al menos 1 partido marcado (de cualquiera de sus clubes).
  const totalMarked = await countMarked(db, user.id);
  const justCompleted = sp.completar === "1" && totalMarked > 0;

  return (
    <div className="stack">
      <div className="club-banner row">
        <Jersey club={clubIdentity(club)} size={72} number="12" />
        <div>
          <div className="small">{club.name}</div>
          <h1>Selección de partidos</h1>
          <p className="muted" style={{ margin: 0 }}>
            Llevas <strong>{myIds.size}</strong> {myIds.size === 1 ? "partido marcado" : "partidos marcados"} · <Link href="/carnet">ver mi Galería</Link>
            {notesEnabled() && (
              <>
                {" "}
                · <Link href="/notas">mis notas</Link>
              </>
            )}
          </p>
        </div>
      </div>

      {justCompleted && (
        <div className="card mark-help mark-done" role="status">
          <strong>¡Listo, tu cuenta está terminada! 🎉</strong>
          <span>
            Ya apareces en el estadio de GaluchaStats. Sigue marcando partidos o <Link href="/carnet">mira tu Galería</Link>.
          </span>
        </div>
      )}

      {totalMarked === 0 && (
        <div className="card mark-help">
          <strong>Último paso para terminar tu cuenta: marca al menos 1 partido</strong>
          <span className="muted">Hasta que marques uno, tu Galería y tu Mufómetro quedan bloqueados.</span>
          <ol className="mark-steps">
            <li>
              Elige el <strong>año</strong> abajo.
            </li>
            <li>
              En cada partido al que fuiste toca <strong>Fui</strong>.
            </li>
            <li>Se guarda solo.</li>
          </ol>
          <span className="muted">
            ¿Prefieres otra forma? <Link href="/importar">Sube una captura de tus entradas</Link> o <Link href="/importar#planilla">pega tu Excel</Link>.
          </span>
        </div>
      )}

      {secondTeam && mainTeam && (
        <nav className="club-switch" aria-label="Elegir club">
          <Link href={BASE} className={showSecond ? undefined : "is-active"} style={{ "--dot": mainTeam.colorPrimary } as React.CSSProperties}>
            {mainTeam.shortName}
          </Link>
          <Link href={`${BASE}?club=segundo`} className={showSecond ? "is-active" : undefined} style={{ "--dot": secondTeam.colorPrimary } as React.CSSProperties}>
            {secondTeam.shortName}
          </Link>
        </nav>
      )}

      {upcoming.length > 0 && (
        <details className="card upcoming-fold">
          <summary>Próximos partidos y entradas ({upcoming.length})</summary>
          <UpcomingMatches matches={upcoming} clubId={club.id} clubs={rivals} />
        </details>
      )}

      <section className="card filter-panel" aria-label="Filtros">
        <div className="filter-group">
          <div className="filter-label">Año</div>
          <div className="chips chips-scroll">
            <Chip to={href(sp, { temporada: "todas" })} active={allYears}>
              Todos
            </Chip>
            {seasons.map((s) => (
              <Chip key={s} to={href(sp, { temporada: String(s) })} active={!allYears && season === s}>
                {s}
              </Chip>
            ))}
          </div>
        </div>

        {competitions.length > 1 && (
          <div className="filter-group">
            <div className="filter-label">Torneo</div>
            <div className="chips chips-scroll">
              <Chip to={href(sp, { competicion: undefined })} active={!sp.competicion}>
                Todos
              </Chip>
              {competitions.map((c) => (
                <Chip key={c.id} to={href(sp, { competicion: c.id })} active={sp.competicion === c.id}>
                  {c.name}
                </Chip>
              ))}
            </div>
          </div>
        )}

        <div className="filter-group">
          <div className="filter-label">Mostrar</div>
          <div className="chips">
            <Chip to={href(sp, { solo: undefined })} active={!onlyMine}>
              Todos
            </Chip>
            <Chip to={href(sp, { solo: "1" })} active={onlyMine}>
              Los que marqué ({myIds.size})
            </Chip>
          </div>
        </div>

        <details className="filter-more" open={!!sp.rival}>
          <summary>Buscar por rival{rivalName ? `: ${rivalName}` : ""}</summary>
          <AutoFilterForm className="filter-rival">
            {showSecond && <input type="hidden" name="club" value="segundo" />}
            {sp.temporada && <input type="hidden" name="temporada" value={sp.temporada} />}
            {sp.competicion && <input type="hidden" name="competicion" value={sp.competicion} />}
            {onlyMine && <input type="hidden" name="solo" value="1" />}
            <label htmlFor="rival" className="sr-only">
              Rival
            </label>
            <select id="rival" name="rival" defaultValue={sp.rival ?? ""}>
              <option value="">Todos los rivales</option>
              {rivals.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </AutoFilterForm>
        </details>
      </section>

      <div className="filter-summary" role="status">
        <span>
          {matches.length} {matches.length === 1 ? "partido" : "partidos"} · {allYears ? "todos los años" : season}
          {compName ? ` · ${compName}` : ""}
          {rivalName ? ` · vs ${rivalName}` : ""}
          {onlyMine ? " · solo los que marcaste" : ""}
        </span>
        {hasFilters && (
          <Link href={href(clean, {})} scroll={false} className="filter-clear">
            Quitar filtros
          </Link>
        )}
      </div>

      <div className="card filter-results">
        {matches.length === 0 ? (
          <p className="muted">
            {onlyMine ? "Aún no marcaste partidos con estos filtros." : "No hay partidos con estos filtros."}{" "}
            {hasFilters && <Link href={href(clean, {})}>Quitar filtros</Link>}
          </p>
        ) : (
          <Paged>
            {matches.map((m) => (
              <MatchRow key={m.id} match={m} highlight={club.id} goals={goals.get(m.id)}>
                <AttendanceToggle matchId={m.id} initial={modes.get(m.id) ?? "ninguno"} upcoming={m.date > today} />
                {notesEnabled() && m.date <= today && <NoteButton matchId={m.id} initial={notes.get(m.id) ?? ""} />}
              </MatchRow>
            ))}
          </Paged>
        )}
      </div>
      {myIds.size > 0 && (
        <div className="mark-bar" role="status">
          <span>
            <strong>{myIds.size}</strong> {myIds.size === 1 ? "partido marcado" : "partidos marcados"}
          </span>
          <Link className="btn" href="/carnet">
            Ver mi Galería →
          </Link>
        </div>
      )}
    </div>
  );
}
