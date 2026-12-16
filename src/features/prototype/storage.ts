import { initialState, stateSchema, type State } from "./model";
export const STORAGE_KEY = "doroboty.prototype.v2";
export const LEGACY_STORAGE_KEY = "doroboty.prototype.v1";
export const MAX_IMPORT_BYTES = 2_000_000;
export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export function parseState(raw: string): State {
  if (new TextEncoder().encode(raw).length > MAX_IMPORT_BYTES)
    throw new Error("Plik jest za duży (maksymalnie 2 MB).");
  let state: State;
  try {
    state = stateSchema.parse(JSON.parse(raw));
  } catch {
    throw new Error(
      "Nieprawidłowy plik lub nieobsługiwana wersja danych. Dotychczasowy stan pozostaje bez zmian.",
    );
  }
  serializeState(state);
  return state;
}
export function serializeState(state: State) {
  // An old v1 export at the byte limit must still fit after schema defaults are applied.
  const data = state.projectCards.length ? state : { ...state, projectCards: undefined };
  const raw = JSON.stringify(data, null, 2);
  if (new TextEncoder().encode(raw).length > MAX_IMPORT_BYTES)
    throw new Error(
      "Scenariusz przekroczyłby limit 2 MB. Nie zapisano zmiany. Skróć treść lub zmniejsz załącznik i spróbuj ponownie.",
    );
  return raw;
}
export function readState(storage: StoragePort | null) {
  if (!storage)
    return {
      state: initialState(),
      issue:
        "Zapis w przeglądarce jest niedostępny. W ustawieniach możesz pobrać aktualny scenariusz.",
      blocked: false,
      original: null,
    };
  let raw: string | null = null;
  try {
    const current = storage.getItem(STORAGE_KEY);
    raw = current ?? storage.getItem(LEGACY_STORAGE_KEY);
    const state = raw === null ? initialState() : parseState(raw);
    let issue = "";
    if (current === null && raw !== null) {
      try {
        writeScenario(storage, serializeState(state));
      } catch {
        issue =
          "Nie udało się utworzyć osobnego zapisu dla tej wersji. Wyeksportuj scenariusz przed wycofaniem wersji.";
      }
    }
    return { state, issue, blocked: false, original: null };
  } catch {
    return {
      state: initialState(),
      issue:
        "Nie udało się odczytać zapisu. Dotychczasowe dane nie zostaną nadpisane. Pobierz je w ustawieniach, a następnie zaimportuj poprawny plik lub zresetuj scenariusz.",
      blocked: true,
      original: raw,
    };
  }
}
export function writeScenario(storage: StoragePort | null, raw: string) {
  if (!storage)
    throw new Error(
      "Zapis w przeglądarce jest niedostępny. Wyeksportuj dotychczasowy scenariusz w ustawieniach.",
    );
  try {
    storage.setItem(STORAGE_KEY, raw);
  } catch {
    throw new Error(
      "Nie udało się zapisać zmian w przeglądarce. Wyeksportuj dane przed zamknięciem strony.",
    );
  }
}
