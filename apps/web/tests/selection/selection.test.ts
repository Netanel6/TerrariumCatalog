import { describe, expect, it } from 'vitest';
import {
  MAX_QUANTITY,
  initialSelection,
  parseStoredLines,
  selectionCount,
  selectionReducer,
  selectionTotal,
  type PlantSnapshot,
  type SelectionState,
} from '@/feature/selection/domain/selection';

const macodes: PlantSnapshot = {
  plantId: '1',
  name: 'Macodes',
  unitPrice: 80,
  imageUrl: 'https://img/1.jpg',
  available: true,
};
const moss: PlantSnapshot = {
  ...macodes,
  plantId: '2',
  name: 'Moss',
  unitPrice: 30,
};
const gone: PlantSnapshot = {
  ...macodes,
  plantId: '3',
  name: 'Gone',
  unitPrice: 10,
  available: false,
};

function run(
  state: SelectionState,
  ...actions: Parameters<typeof selectionReducer>[1][]
) {
  return actions.reduce(
    (current, action) => selectionReducer(current, action),
    state,
  );
}

describe('selection reducer', () => {
  it('adds an available plant once with quantity 1', () => {
    const state = run(
      initialSelection,
      { type: 'add', plant: macodes },
      { type: 'add', plant: macodes },
    );
    expect(state.lines).toEqual([
      {
        plantId: '1',
        name: 'Macodes',
        unitPrice: 80,
        imageUrl: 'https://img/1.jpg',
        quantity: 1,
      },
    ]);
  });

  it('refuses to add an unavailable plant', () => {
    expect(run(initialSelection, { type: 'add', plant: gone })).toBe(
      initialSelection,
    );
  });

  it('increments and decrements, never below 1 and never above the cap', () => {
    let state = run(initialSelection, { type: 'add', plant: macodes });
    state = run(state, { type: 'dec', plantId: '1' });
    expect(state.lines[0]?.quantity).toBe(1);
    for (let i = 0; i < MAX_QUANTITY + 5; i++)
      state = run(state, { type: 'inc', plantId: '1' });
    expect(state.lines[0]?.quantity).toBe(MAX_QUANTITY);
  });

  it('removes a line and clears everything', () => {
    const state = run(
      initialSelection,
      { type: 'add', plant: macodes },
      { type: 'add', plant: moss },
    );
    expect(
      run(state, { type: 'remove', plantId: '1' }).lines.map((l) => l.plantId),
    ).toEqual(['2']);
    expect(run(state, { type: 'clear' })).toEqual(initialSelection);
  });

  it('counts items and totals with the unit price', () => {
    const state = run(
      initialSelection,
      { type: 'add', plant: macodes },
      { type: 'add', plant: moss },
      { type: 'inc', plantId: '2' },
    );
    expect(selectionCount(state.lines)).toBe(3);
    expect(selectionTotal(state.lines)).toBe(80 + 2 * 30);
  });

  it('refreshes prices and drops plants that disappeared or became unavailable', () => {
    const state = run(
      initialSelection,
      { type: 'add', plant: macodes },
      { type: 'add', plant: moss },
    );
    const next = selectionReducer(state, {
      type: 'sync',
      plants: [
        { ...macodes, unitPrice: 70 },
        { ...moss, available: false },
      ],
    });
    expect(next.lines.map((l) => [l.plantId, l.unitPrice])).toEqual([
      ['1', 70],
    ]);
  });
});

describe('parseStoredLines', () => {
  it('keeps valid lines and drops anything malformed or duplicated', () => {
    const lines = parseStoredLines([
      { plantId: '1', name: 'A', unitPrice: 10, imageUrl: '', quantity: 2 },
      {
        plantId: '1',
        name: 'A again',
        unitPrice: 10,
        imageUrl: '',
        quantity: 1,
      },
      { plantId: '2', name: 'B', unitPrice: 10.5, imageUrl: '', quantity: 1 },
      { plantId: '3', name: 'C', unitPrice: 10, imageUrl: '', quantity: 0 },
      'nope',
    ]);
    expect(lines.map((l) => l.plantId)).toEqual(['1']);
    expect(parseStoredLines('not a list')).toEqual([]);
  });
});
