import { CountUp } from "../CountUp.tsx";

export interface BigNumber {
  icon: string;
  /** Un número (cuenta hacia arriba) o un texto corto. */
  value: number | string;
  suffix?: string;
  label: string;
  sub?: string;
  tone?: "good" | "bad" | "plain";
}

/** "Tu Galería en números": recuadros grandes con lo que más se entiende de un vistazo. */
export function BigNumbers({ items }: { items: BigNumber[] }) {
  return (
    <ul className="bn">
      {items.map((it) => (
        <li key={it.label} className={`bn-tile ${it.tone ?? "plain"}`}>
          <span className="bn-icon" aria-hidden="true">
            {it.icon}
          </span>
          <strong className="bn-value">{typeof it.value === "number" ? <CountUp value={it.value} suffix={it.suffix} /> : it.value}</strong>
          <span className="bn-label">{it.label}</span>
          {it.sub && <span className="bn-sub">{it.sub}</span>}
        </li>
      ))}
    </ul>
  );
}
