export interface ClubOption {
  id: string;
  name: string;
  division?: "primera" | "b" | "segunda";
}

const GROUPS = [
  ["primera", "Primera División"],
  ["b", "Primera B"],
  ["segunda", "Segunda División"],
] as const;

export function ClubOptions({ clubs }: { clubs: ClubOption[] }) {
  const groups = GROUPS.map(([div, label]) => [label, clubs.filter((c) => (c.division ?? "primera") === div)] as const).filter(([, l]) => l.length > 0);
  if (groups.length <= 1) {
    return (
      <>
        {clubs.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </>
    );
  }
  return (
    <>
      {groups.map(([label, list]) => (
        <optgroup key={label} label={label}>
          {list.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}
