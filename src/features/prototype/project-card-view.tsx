import { Download, Paperclip } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { demoFile, type ProjectCard, type ProjectAttachment } from "./project-card";

export function ProjectBadges({ card }: { card?: ProjectCard }) {
  return (
    <div className="project-badges">
      <Badge variant="secondary">{card ? "Z Kartą projektu" : "Bez Karty projektu"}</Badge>
      {card?.attachment && (
        <Badge variant="secondary">
          <Paperclip aria-hidden="true" />
          Załącznik dodany
        </Badge>
      )}
    </div>
  );
}

function Attachment({ file }: { file: ProjectAttachment }) {
  const demo = file.kind === "demo";
  const name = demo ? demoFile.name : file.name;
  const href = demo
    ? "data:text/plain;charset=utf-8," + encodeURIComponent(demoFile.text)
    : "data:application/octet-stream;base64," + file.data;
  return (
    <>
      <div className="cv-file-row">
        <Paperclip aria-hidden="true" size={18} />
        <div className="cv-file-description">
          <strong>{name}</strong>
          <span>
            {demo
              ? "Plik demonstracyjny · niepoufny"
              : file.privacy === "anonymous"
                ? "Kandydat oznaczył jako zanonimizowane"
                : "Kandydat oznaczył jako niepoufne"}
          </span>
        </div>
        <a
          className={buttonVariants({ variant: "outline", size: "sm" })}
          href={href}
          download={name}
          aria-label={"Pobierz załącznik " + name}
        >
          <Download aria-hidden="true" />
          Pobierz
        </a>
      </div>
      {!demo && (
        <p className="record-caption">Portal nie weryfikuje zawartości ani oznaczenia poufności.</p>
      )}
    </>
  );
}

export const narrative = [
  ["problem", "Problem", "Co wymagało zmiany i dla kogo?"],
  ["contribution", "Mój wkład", "Jakie decyzje i działania należały do Ciebie?"],
  [
    "teamwork",
    "Praca zespołu",
    "Co zrobili inni? Jeśli projekt był samodzielny, zaznacz to tutaj.",
  ],
  ["usage", "Użycie rozwiązania", "Kto korzystał z rozwiązania i na jakim etapie?"],
  [
    "effect",
    "Zaobserwowany efekt",
    "Co się zmieniło? Jeśli wynik jest nieznany, napisz to wprost.",
  ],
] as const;
export const metadata = [
  ["role", "Rola"],
  ["team", "Zespół"],
  ["period", "Okres"],
] as const;

export function ProjectCardView({ card }: { card: ProjectCard }) {
  const measurement = card.measurement;
  return (
    <div className="project-document">
      <h3>{card.title.trim() || "Tytuł projektu"}</h3>
      <dl>
        {metadata.map(([key, label]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{card[key].trim() || "—"}</dd>
          </div>
        ))}
      </dl>
      {narrative.map(([key, label]) => (
        <section key={key}>
          <h4>{label}</h4>
          <p>{card[key].trim() || "—"}</p>
          {key === "effect" && (
            <p className="project-measure">
              <strong>{measurement.measured ? "Metoda pomiaru" : "Pomiar"}</strong> ·{" "}
              {measurement.measured ? measurement.method.trim() || "—" : "Nie mierzono"}
            </p>
          )}
        </section>
      ))}
      <section>
        <h4>Załącznik do projektu</h4>
        {card.attachment ? (
          <Attachment file={card.attachment} />
        ) : (
          <span className="record-caption">Załącznik opcjonalny · nie dodano</span>
        )}
      </section>
    </div>
  );
}
