'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import {
  SELECTION_STORAGE_KEY,
  initialSelection,
  parseStoredLines,
  selectionCount,
  selectionReducer,
  selectionTotal,
  type PlantSnapshot,
  type SelectionLine,
} from '../domain/selection';

export type SelectionApi = Readonly<{
  lines: readonly SelectionLine[];
  count: number;
  total: number;
  isSelected: (plantId: string) => boolean;
  /** Adds an available plant, or removes it when it is already chosen. */
  toggle: (plant: PlantSnapshot) => void;
  inc: (plantId: string) => void;
  dec: (plantId: string) => void;
  remove: (plantId: string) => void;
  clear: () => void;
  /** Refreshes chosen plants from the catalog and drops the ones no longer available. */
  sync: (plants: readonly PlantSnapshot[]) => void;
}>;

const SelectionContext = createContext<SelectionApi | null>(null);

function readSaved(): unknown {
  try {
    return JSON.parse(
      window.localStorage.getItem(SELECTION_STORAGE_KEY) ?? '[]',
    );
  } catch {
    return [];
  }
}

/**
 * One selection for the whole site. It starts empty on the server, then loads the saved
 * selection after mount, so the first render matches the server output.
 */
export function SelectionProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(selectionReducer, initialSelection);
  const hydrated = useRef(false);

  useEffect(() => {
    hydrated.current = true;
    dispatch({ type: 'hydrate', lines: parseStoredLines(readSaved()) });
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      window.localStorage.setItem(
        SELECTION_STORAGE_KEY,
        JSON.stringify(state.lines),
      );
    } catch {
      // Storage can be full or blocked. The selection still works for this visit.
    }
  }, [state.lines]);

  const inc = useCallback(
    (plantId: string) => dispatch({ type: 'inc', plantId }),
    [],
  );
  const dec = useCallback(
    (plantId: string) => dispatch({ type: 'dec', plantId }),
    [],
  );
  const remove = useCallback(
    (plantId: string) => dispatch({ type: 'remove', plantId }),
    [],
  );
  const clear = useCallback(() => dispatch({ type: 'clear' }), []);
  const sync = useCallback(
    (plants: readonly PlantSnapshot[]) => dispatch({ type: 'sync', plants }),
    [],
  );

  const lines = state.lines;
  const toggle = useCallback(
    (plant: PlantSnapshot) => {
      if (lines.some((line) => line.plantId === plant.plantId))
        dispatch({ type: 'remove', plantId: plant.plantId });
      else dispatch({ type: 'add', plant });
    },
    [lines],
  );

  const value = useMemo<SelectionApi>(
    () => ({
      lines,
      count: selectionCount(lines),
      total: selectionTotal(lines),
      isSelected: (plantId) => lines.some((line) => line.plantId === plantId),
      toggle,
      inc,
      dec,
      remove,
      clear,
      sync,
    }),
    [lines, toggle, inc, dec, remove, clear, sync],
  );

  return (
    <SelectionContext.Provider value={value}>
      {children}
    </SelectionContext.Provider>
  );
}

export function useSelection(): SelectionApi {
  const value = useContext(SelectionContext);
  if (!value)
    throw new Error('useSelection must be used inside SelectionProvider');
  return value;
}
