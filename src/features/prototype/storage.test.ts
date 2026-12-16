import { describe, expect, it } from "vitest";
import { initialState } from "./model";
import {
  LEGACY_STORAGE_KEY,
  MAX_IMPORT_BYTES,
  parseState,
  readState,
  writeScenario,
  serializeState,
  STORAGE_KEY,
} from "./storage";
function memory(raw: string | null = null) {
  const values = new Map(raw === null ? [] : [[STORAGE_KEY, raw]]);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}
describe("browser persistence and recovery", () => {
  it("round-trips a complete valid scenario", () => {
    const storage = memory();
    const s = initialState();
    writeScenario(storage, serializeState(s));
    expect(readState(storage).state).toEqual(s);
    expect(parseState(serializeState(s))).toEqual(s);
  });
  it("copies a legacy save on first read and keeps later legacy writes isolated", () => {
    const storage = memory();
    const old = initialState();
    old.activePersonId = "candidate-marek";
    storage.setItem(LEGACY_STORAGE_KEY, serializeState(old));
    expect(readState(storage).state).toEqual(old);
    expect(storage.getItem(STORAGE_KEY)).toBe(serializeState(old));
    storage.setItem(LEGACY_STORAGE_KEY, serializeState(initialState()));
    expect(readState(storage).state.activePersonId).toBe("candidate-marek");
    storage.setItem(STORAGE_KEY, "{");
    expect(readState(storage).original).toBe("{");
    expect(storage.getItem(LEGACY_STORAGE_KEY)).toBe(serializeState(initialState()));
  });
  it("protects incompatible/corrupt original saves", () => {
    for (const raw of ["{", JSON.stringify({ ...initialState(), version: 2 })]) {
      const storage = memory(raw);
      const loaded = readState(storage);
      expect(loaded.blocked).toBe(true);
      expect(loaded.original).toBe(raw);
      expect(storage.getItem(STORAGE_KEY)).toBe(raw);
    }
  });
  it("does not fail startup when storage access is denied", () => {
    expect(readState(null).state.jobs.length).toBeGreaterThan(0);
    expect(
      readState({
        getItem() {
          throw new Error("Denied");
        },
        setItem() {},
      }).blocked,
    ).toBe(true);
  });
  it("reports quota/write failure without altering the original", () => {
    const old = "old";
    const storage = {
      getItem: () => old,
      setItem() {
        throw new Error("QuotaExceededError");
      },
    };
    expect(() => writeScenario(storage, serializeState(initialState()))).toThrow("Wyeksportuj");
    expect(storage.getItem()).toBe(old);
  });
  it("rejects invalid references and oversized files", () => {
    const s = initialState();
    s.saved = [{ candidateId: "missing", jobId: s.jobs[0].id }];
    expect(() => parseState(JSON.stringify(s))).toThrow("Dotychczasowy stan");
    expect(() => parseState(" ".repeat(MAX_IMPORT_BYTES + 1))).toThrow("za duży");
  });
  it("accepts legacy appearance preferences without changing scenario data", () => {
    const state = initialState();
    for (const theme of ["dark", "system", "light"]) {
      expect(parseState(JSON.stringify({ ...state, theme }))).toEqual(state);
    }
  });
});
