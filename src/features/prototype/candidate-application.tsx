import type { ProjectCard } from "./project-card";
import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { Notice } from "./shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { ApplicationRecord } from "./application-record";
import type { Application } from "./model";
import { usePrototype } from "./store";

export function CandidateApplication({
  application,
  card,
}: {
  application: Application;
  card?: ProjectCard;
}) {
  const location = useLocation();
  const { state, run } = usePrototype();
  const [confirming, setConfirming] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const statusRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const focusAfter = useRef<"status" | "trigger" | "confirm" | null>(null);
  const company = state.companies.find((item) => item.id === application.companyId);
  const terminal = ["withdrawn", "rejected", "hired"].includes(application.stage);

  useLayoutEffect(() => {
    const targets = { status: statusRef, trigger: triggerRef, confirm: confirmRef };
    if (focusAfter.current) targets[focusAfter.current].current?.focus();
    focusAfter.current = null;
  }, [confirming, application.stage]);

  return (
    <>
      {card && location.state?.cardSaved && (
        <Notice>
          Karta projektu została dołączona. Znajdziesz ją w zakładce „Karta projektu”.
        </Notice>
      )}
      <ApplicationRecord
        application={application}
        card={card}
        companyName={company?.name ?? ""}
        audience="candidate"
        history={application.events.map(({ stage, at }) => ({ stage, at }))}
        statusRef={statusRef}
        footer={
          terminal ? (
            <p className="record-caption">
              {application.stage === "withdrawn"
                ? "Aplikacja została wycofana."
                : "Proces rekrutacyjny został zakończony."}
            </p>
          ) : confirming ? (
            <div className="record-withdrawal">
              <p>Czy na pewno chcesz wycofać aplikację?</p>
              <div className="record-actions">
                <Button
                  ref={confirmRef}
                  variant="destructive"
                  onClick={() => {
                    if (run({ type: "withdraw", applicationId: application.id })) {
                      focusAfter.current = "status";
                      setConfirming(false);
                      setAnnouncement("Aplikacja została wycofana.");
                    }
                  }}
                >
                  Potwierdź wycofanie
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    focusAfter.current = "trigger";
                    setConfirming(false);
                  }}
                >
                  Anuluj
                </Button>
              </div>
            </div>
          ) : (
            <div className="record-withdrawal">
              <p className="record-caption">
                To kopia aplikacji z momentu wysłania. Późniejsze zmiany profilu jej nie zmieniają.
              </p>
              <div className="record-actions">
                <Button
                  ref={triggerRef}
                  variant="outline"
                  onClick={() => {
                    focusAfter.current = "confirm";
                    setConfirming(true);
                  }}
                >
                  Wycofaj aplikację
                </Button>
              </div>
            </div>
          )
        }
      >
        {!card && application.stage === "submitted" && !confirming && (
          <div>
            <h3>Krok 2 · Karta projektu (opcjonalnie)</h3>
            <p className="record-caption">
              Twoja aplikacja jest już wysłana. Dodanie Karty nie zmienia Match Score ani miejsca na
              liście.
            </p>
            <div className="record-actions">
              <Link
                className={buttonVariants({ variant: "outline" }) + " project-return"}
                to={`/app/aplikacje/${application.id}/wyslano`}
              >
                Dodaj Kartę projektu przed screeningiem
              </Link>
            </div>
          </div>
        )}
      </ApplicationRecord>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
