import Link from "next/link";
import { requireCompleteUser } from "@/lib/auth.ts";
import { loadCarnet, loadSuma, parseClubView } from "@/lib/carnet.ts";
import { getDb } from "@/lib/db/client.ts";
import { communityComparison } from "@/lib/repo/community.ts";
import { getTeam } from "@/lib/repo/teams.ts";
import { getSecondClubId } from "@/lib/repo/users.ts";
import { CarnetView } from "@/components/CarnetView.tsx";
import { ClubSwitch } from "@/components/carnet/ClubSwitch.tsx";

export const metadata = { title: "Mi Galería · GaluchaStats" };

export default async function MyCarnetPage({ searchParams }: { searchParams: Promise<{ club?: string }> }) {
  const user = await requireCompleteUser();
  const db = await getDb();
  const secondId = await getSecondClubId(db, user.id);
  const view = parseClubView((await searchParams).club, !!secondId);
  const [mainTeam, secondTeam] = await Promise.all([getTeam(db, user.clubId), secondId ? getTeam(db, secondId) : null]);
  const intro = (
    <div className="cv-toolbar">
      {user.isPublic ? (
        <Link href={`/hincha/${user.username}`} className="cv-pill">
          🌐 Tu Galería es pública · /hincha/{user.username}
        </Link>
      ) : (
        <Link href="/perfil" className="cv-pill">
          🔒 Tu Galería es privada · cambiar
        </Link>
      )}
      <Link href="/perfil" className="cv-pill">
        ⚙ Perfil
      </Link>
    </div>
  );
  const sumaData = secondId ? await loadSuma(db, user, secondId) : null;
  const switcher = secondTeam && mainTeam && sumaData && (
    <ClubSwitch base="/carnet" view={view} main={mainTeam.shortName} second={secondTeam.shortName} suma={sumaData.suma} mainColor={mainTeam.colorPrimary} secondColor={secondTeam.colorPrimary} />
  );
  const addSecond = !secondId && (
    <Link href="/perfil" className="cv-pill cv-pill-add">
      ➕ ¿Vas al estadio de otro club? Agrega tu segundo club
    </Link>
  );
  const data =
    view === "suma" && secondId
      ? await loadCarnet(db, user, user.clubId, secondId)
      : await loadCarnet(db, user, view === "segundo" && secondId ? secondId : user.clubId);
  const community =
    view === "principal" ? await communityComparison(db, user.id) : view === "segundo" && secondId ? await communityComparison(db, user.id, secondId) : null;
  return (
    <div className="stack">
      {intro}
      {switcher}
      {addSecond}
      <CarnetView username={user.username} memberId={user.id} {...data} isOwner isPublic={user.isPublic} community={community} />
    </div>
  );
}
