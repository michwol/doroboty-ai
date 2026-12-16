import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { CheckCircle2, Eye, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { usePrototype } from "./store";
import type { Application } from "./model";
import {
  attachmentSchema,
  demoFile,
  fileLimit,
  projectCardSchema,
  sampleProject,
  type ProjectCard,
  type ProjectAttachment,
} from "./project-card";
import { metadata, narrative, ProjectCardView } from "./project-card-view";

const choices = [
  ["none", "Nie dodaję załącznika"],
  ["anonymous", "Załącznik jest zanonimizowany"],
  ["public", "Załącznik nie zawiera danych poufnych"],
  ["demo", "Użyj pliku demonstracyjnego (niepoufny)"],
] as const;
type Privacy = (typeof choices)[number][0];
const initial = {
  title: "",
  role: "",
  team: "",
  period: "",
  problem: "",
  contribution: "",
  teamwork: "",
  usage: "",
  effect: "",
};
type TextKey = keyof typeof initial;

export function ProjectCardEditor({ application }: { application: Application }) {
  const { run } = usePrototype();
  const navigate = useNavigate();
  const detail = "/app/aplikacje/" + application.id;
  const [fields, setFields] = useState(initial);
  const [measured, setMeasured] = useState(false);
  const [method, setMethod] = useState("");
  const [privacy, setPrivacy] = useState<Privacy>("none");
  const [attachment, setAttachment] = useState<ProjectAttachment>();
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [replace, setReplace] = useState(false);
  const [example, setExample] = useState(false);
  const preview = useRef<HTMLElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const reader = useRef<FileReader | null>(null);
  const canChooseFile = privacy === "anonymous" || privacy === "public";
  const card: ProjectCard = {
    ...fields,
    applicationId: application.id,
    measurement: measured ? { measured: true, method } : { measured: false },
    attachment,
  };
  const validation = projectCardSchema.safeParse(card);
  const errors = new Set(
    validation.success ? [] : validation.error.issues.map((issue) => issue.path[0]),
  );
  const missingFile = canChooseFile && !attachment;
  function choosePrivacy(next: Privacy) {
    reader.current?.abort();
    setReading(false);
    if (fileInput.current) fileInput.current.value = "";
    setFileError("");
    setPrivacy(next);
    setAttachment(next === "demo" ? sampleProject.attachment : undefined);
  }
  function selectFile(file?: File) {
    reader.current?.abort();
    setReading(false);
    setAttachment(undefined);
    setFileError("");
    if (!file || !canChooseFile) return;
    if (file.size > fileLimit || !file.size) {
      setFileError("Wybierz niepusty plik do 256 KB.");
      return;
    }
    const next = new FileReader();
    reader.current = next;
    setReading(true);
    next.onerror = () => {
      setReading(false);
      setFileError("Nie udało się odczytać pliku. Wybierz inny.");
    };
    next.onload = () => {
      setReading(false);
      const result = attachmentSchema.safeParse({
        kind: "local",
        privacy,
        name: file.name,
        data: String(next.result).split(",")[1],
      });
      if (result.success) setAttachment(result.data);
      else setFileError("Wybierz poprawny PDF lub PNG z nazwą do 200 znaków.");
    };
    next.readAsDataURL(file);
  }
  function fillExample() {
    const { attachment, measurement, ...text } = sampleProject;
    setFields(text);
    setMeasured(measurement.measured);
    setMethod("");
    choosePrivacy(attachment.kind);
    setAttempted(false);
    setReplace(false);
    setExample(true);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    if (reading) return;
    if (!validation.success || missingFile) {
      const form = event.currentTarget;
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    if (run({ type: "attach_project_card", card: validation.data }))
      navigate(detail, { replace: true, state: { cardSaved: true } });
  }
  function field(key: TextKey, label: string, hint?: string) {
    const invalid = attempted && errors.has(key);
    const Control = hint ? Textarea : Input;
    return (
      <div key={key} className="field">
        <label htmlFor={"project-" + key}>{label}</label>
        {hint && (
          <p id={"hint-" + key} className="record-caption">
            {hint}
          </p>
        )}
        <Control
          id={"project-" + key}
          required
          maxLength={hint ? 1500 : 160}
          value={fields[key]}
          onChange={(event) => {
            setFields({ ...fields, [key]: event.target.value });
          }}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? "error-" + key : hint ? "hint-" + key : undefined}
        />
        {invalid && (
          <p className="error-message" id={"error-" + key}>
            Uzupełnij pole „{label}”.
          </p>
        )}
      </div>
    );
  }
  const methodError = attempted && errors.has("measurement");
  const attachmentError =
    fileError ||
    (attempted && missingFile && !reading
      ? "Wybierz plik lub zaznacz „Nie dodaję załącznika”."
      : "");
  return (
    <article className="project-editor">
      <div className="project-progress">
        <span>
          <CheckCircle2 size={18} aria-hidden="true" />
          Krok 1 · Aplikacja została wysłana.
        </span>
        <Badge variant="secondary">Krok 2 · Opcjonalnie</Badge>
      </div>
      <h1>Dodaj Kartę projektu przed screeningiem</h1>
      <p className="project-context">
        {application.candidateName} · <Link to={detail}>{application.jobTitle}</Link>
      </p>
      <p>Opisz jeden projekt. Pominięcie Karty nie zmienia Match Score ani miejsca na liście.</p>
      <div className="record-actions project-tools">
        <Button
          variant="outline"
          type="button"
          onClick={() =>
            Object.values(fields).some(Boolean) || method || privacy !== "none"
              ? setReplace(true)
              : fillExample()
          }
        >
          <FileText aria-hidden="true" />
          Wypełnij przykładowym projektem AI
        </Button>
        <Button
          type="button"
          className="project-jump"
          variant="link"
          onClick={() => {
            preview.current?.focus({ preventScroll: true });
            preview.current?.scrollIntoView({ block: "start" });
          }}
        >
          Zobacz podgląd rekrutera
        </Button>
        <Button variant="ghost" type="button" onClick={() => navigate(detail, { replace: true })}>
          Pomiń
        </Button>
      </div>
      <ConfirmDialog
        open={replace}
        onOpenChange={setReplace}
        pending={false}
        title="Zastąpić treść Karty przykładem?"
        description="Twoje wpisy i wybrany załącznik zostaną zastąpione danymi demonstracyjnymi."
        label="Wstaw przykład"
        onConfirm={fillExample}
      />
      <div className="project-columns">
        <form
          className="record-sheet project-form"
          noValidate
          onSubmit={submit}
          aria-labelledby="project-heading"
        >
          <header>
            <h2 id="project-heading">Twój projekt</h2>
            <p className="record-caption">
              Wypełnij wszystkie pola opisu. Załącznik jest opcjonalny. Używaj tylko fikcyjnych
              danych.
            </p>
            {example && (
              <p role="status" className="project-example">
                Wstawiono przykład. Możesz zmienić opis i załącznik.
              </p>
            )}
          </header>
          {field("title", "Tytuł projektu")}
          <div className="project-meta-fields">
            {metadata.map(([key, label]) => field(key, label))}
          </div>
          {narrative.map(([key, label, hint]) => field(key, label, hint))}
          <fieldset>
            <legend>Pomiar efektu</legend>
            {[false, true].map((value) => (
              <label key={String(value)}>
                <input
                  type="radio"
                  name="measurement"
                  checked={measured === value}
                  onChange={() => setMeasured(value)}
                />
                {value ? "Mierzono — podaj metodę" : "Nie mierzono"}
              </label>
            ))}
            {measured && (
              <div className="field">
                <label htmlFor="project-method">Metoda pomiaru</label>
                <Textarea
                  id="project-method"
                  required
                  maxLength={1500}
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  aria-invalid={methodError || undefined}
                  aria-describedby={methodError ? "method-error" : undefined}
                />
                {methodError && (
                  <p className="error-message" id="method-error">
                    Opisz, co porównano i w jakim okresie.
                  </p>
                )}
              </div>
            )}
          </fieldset>
          <section className="project-files">
            <h3>Załącznik do projektu (opcjonalnie)</h3>
            <p className="record-caption">
              To Twoja deklaracja. Portal nie sprawdza poufności. Dołączony plik będzie dostępny w
              tej przeglądarce i w eksporcie całego scenariusza.
            </p>
            <fieldset>
              <legend>Oznaczenie poufności</legend>
              {choices.map(([value, label]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="privacy"
                    checked={privacy === value}
                    onChange={() => choosePrivacy(value)}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
            {privacy === "demo" ? (
              <p>{demoFile.name}</p>
            ) : (
              <div className="field">
                <label htmlFor="project-file">Wybierz plik (PDF lub PNG, do 256 KB)</label>
                <input
                  id="project-file"
                  ref={fileInput}
                  type="file"
                  accept=".pdf,.png"
                  disabled={!canChooseFile}
                  onChange={(e) => selectFile(e.target.files?.[0])}
                  aria-invalid={!!attachmentError || undefined}
                  aria-describedby={attachmentError ? "file-error" : "file-help"}
                />
                <p id="file-help" className="record-caption">
                  {reading
                    ? "Odczytywanie pliku…"
                    : canChooseFile
                      ? "Wybierz tylko fikcyjny materiał."
                      : "Najpierw wybierz deklarację poufności."}
                </p>
                {attachmentError && (
                  <p id="file-error" role="alert" className="error-message">
                    {attachmentError}
                  </p>
                )}
              </div>
            )}
          </section>
          <div className="record-footer">
            <p className="record-caption">
              Sprawdź podgląd. Po dołączeniu Karty nie będzie można jej zmienić.
            </p>
            <div className="record-actions">
              <Button type="submit" ref={saveButton} disabled={reading}>
                Dołącz Kartę do aplikacji
              </Button>
              <Button
                variant="ghost"
                type="button"
                onClick={() => navigate(detail, { replace: true })}
              >
                Pomiń — zostaw aplikację bez Karty
              </Button>
            </div>
          </div>
        </form>
        <aside
          ref={preview}
          className="record-sheet project-preview"
          aria-label="Podgląd rekrutera"
          tabIndex={0}
        >
          <div className="project-preview-title">
            <Eye aria-hidden="true" size={18} />
            <h2>Podgląd rekrutera</h2>
          </div>
          <ProjectCardView card={card} />
          <div className="record-actions project-jump">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                saveButton.current?.focus({ preventScroll: true });
                saveButton.current?.scrollIntoView({ block: "center" });
              }}
            >
              Wróć do formularza
            </Button>
          </div>
        </aside>
      </div>
    </article>
  );
}
