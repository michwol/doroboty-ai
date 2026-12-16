import { describe, expect, it } from "vitest";
import { initialState, transition, type State } from "./model";
import { sampleProject, projectCardSchema } from "./project-card";
import { parseState, serializeState } from "./storage";

const select = (state: State, id: string) => transition(state, { type: "select_person", id });
const owner = () => select(initialState(), "candidate-marek");
const card = { ...sampleProject, applicationId: "application-example" };
const attach = { type: "attach_project_card", card } as const;

describe("optional project card", () => {
  it("reads legacy v1 and round-trips the card without touching applications or scores", () => {
    const state = owner();
    const old = JSON.parse(serializeState(state));
    delete old.projectCards;
    expect(parseState(JSON.stringify(old))).toEqual(state);
    const next = transition(state, attach);
    expect(next).toEqual({ ...state, projectCards: [card] });
    expect(parseState(serializeState(next))).toEqual(next);
    expect(() => transition(next, attach)).toThrow("już");
  });
  it("accepts no attachment and requires a method only for measured results", () => {
    const textOnly = {
      ...card,
      attachment: undefined,
      measurement: {
        measured: true as const,
        method: "Porównanie czasu obsługi przed i po pilotażu",
      },
    };
    expect(transition(owner(), { ...attach, card: textOnly }).projectCards[0]).toEqual(textOnly);
    for (const invalid of [
      { measurement: { measured: true, method: " " } },
      { measurement: { measured: false, method: "test" } },
      { teamwork: " " },
      { contribution: "" },
      { attachment: { kind: "local", name: "file.pdf", data: "JVBERi0xLjQK" } },
      { attachment: { kind: "demo", privacy: "anonymous" } },
      { attachment: { kind: "local", privacy: "public", name: "file.pdf", data: "YWJjZGVmZ2hp" } },
    ])
      expect(projectCardSchema.safeParse({ ...card, ...invalid }).success).toBe(false);
  });
  it("rejects orphan and duplicate imports", () => {
    for (const projectCards of [[card, card], [{ ...card, applicationId: "missing" }]])
      expect(() => parseState(JSON.stringify({ ...owner(), projectCards }))).toThrow(
        "Nieprawidłowy",
      );
  });
  it("allows only the submitting candidate before review or withdrawal", () => {
    const employer = select(owner(), "employer-brightlabs");
    const reviewed = transition(employer, {
      type: "stage",
      applicationId: card.applicationId,
      stage: "reviewed",
      note: "",
    });
    const withdrawn = transition(owner(), { type: "withdraw", applicationId: card.applicationId });
    for (const state of [
      employer,
      select(owner(), "candidate-anna"),
      withdrawn,
      select(reviewed, "candidate-marek"),
    ])
      expect(() => transition(state, attach)).toThrow();
  });
});
