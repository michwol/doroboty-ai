import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { initialState, transition, type Action, type State } from "./model";
import { parseState, readState, serializeState, writeScenario, type StoragePort } from "./storage";
function browserStorage(): StoragePort | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function useStore() {
  const [loaded] = useState(() => readState(browserStorage()));
  const [state, setState] = useState(loaded.state);
  const [issue, setIssue] = useState(loaded.issue);
  const [error, setError] = useState("");
  // Settings remounts when import or reset changes the active person.
  const [scenarioMessage, setScenarioMessage] = useState("");
  const [blocked, setBlocked] = useState(loaded.blocked);
  const latest = useRef(state);
  function commit(next: State, mode: "edit" | "select_person" | "replace" = "edit") {
    const raw = serializeState(next);
    if (blocked && mode === "edit")
      throw new Error(
        "Przed zapisaniem zmian odzyskaj dane przez import lub reset w ustawieniach.",
      );
    if (!blocked || mode === "replace") {
      try {
        writeScenario(browserStorage(), raw);
        setIssue("");
        setBlocked(false);
      } catch (e) {
        setIssue((e as Error).message);
        // Keep persona navigation available to reach recovery and export.
        if (mode !== "select_person")
          throw new Error(
            "Zmiana nie została zapisana. Sprawdź dostępne miejsce i uprawnienia przeglądarki.",
          );
      }
    }
    latest.current = next;
    setState(next);
    setError("");
  }
  function run(action: Action) {
    try {
      commit(
        transition(latest.current, action),
        action.type === "select_person" ? "select_person" : "edit",
      );
      return true;
    } catch (e) {
      setError(
        e instanceof Error && e.name !== "ZodError"
          ? e.message
          : "Sprawdź poprawność i długość wprowadzonych danych.",
      );
      return false;
    }
  }
  function importState(raw: string) {
    try {
      const next = parseState(raw);
      commit(next, "replace");
      setScenarioMessage("Dane zostały zaimportowane.");
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }
  useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);
  return {
    state,
    issue,
    error,
    blocked,
    original: loaded.original,
    run,
    importState,
    scenarioMessage,
    clearFeedback: () => {
      setError("");
      setScenarioMessage("");
    },
    reset: () => {
      try {
        commit(initialState(), "replace");
        setScenarioMessage("Przywrócono scenariusz początkowy.");
      } catch (e) {
        setError((e as Error).message);
      }
    },
  };
}
type Store = ReturnType<typeof useStore>;
const Context = createContext<Store | null>(null);
export function PrototypeProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function usePrototype() {
  const store = useContext(Context);
  if (!store) throw new Error("PrototypeProvider is required");
  return store;
}
