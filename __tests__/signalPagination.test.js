jest.mock('../src/api/signals', () => ({ signalApi: {} }));

import signalReducer, { clearSignals, fetchSignals, fetchCategories, fetchLatest } from '../src/store/signalSlice';

const page = (number, lastPage, ids) => ({
  data: {
    data: ids.map(id => ({ id })),
    current_page: number,
    last_page: lastPage,
  },
});

describe('signal list pagination', () => {
  test('loads the last page once and removes duplicate IDs', () => {
    let state = signalReducer(undefined, { type: '@@INIT' });
    state = signalReducer(state, fetchSignals.pending('first', { page: 1 }));
    state = signalReducer(state, fetchSignals.fulfilled(page(1, 2, [1, 2]), 'first', { page: 1 }));
    expect(state.page).toBe(2);
    expect(state.lastPage).toBe(2);

    state = signalReducer(state, fetchSignals.pending('second', { page: 2 }));
    state = signalReducer(state, fetchSignals.fulfilled(page(2, 2, [2, 3]), 'second', { page: 2 }));
    expect(state.items.map(item => item.id)).toEqual([1, 2, 3]);
    expect(state.page).toBe(3);
  });

  test('ignores an old response after category change or refresh', () => {
    let state = signalReducer(undefined, { type: '@@INIT' });
    state = signalReducer(state, fetchSignals.pending('old', { page: 1 }));
    state = signalReducer(state, clearSignals());
    state = signalReducer(state, fetchSignals.pending('new', { page: 1, category_id: 4 }));
    state = signalReducer(state, fetchSignals.fulfilled(page(1, 1, [99]), 'old', { page: 1 }));
    expect(state.items).toEqual([]);
    state = signalReducer(state, fetchSignals.fulfilled(page(1, 1, [4]), 'new', { page: 1, category_id: 4 }));
    expect(state.items.map(item => item.id)).toEqual([4]);
  });

  test('category and home requests do not clear a pending list spinner', () => {
    let state = signalReducer(undefined, { type: '@@INIT' });
    state = signalReducer(state, fetchSignals.pending('list', { page: 1 }));
    state = signalReducer(state, fetchCategories.fulfilled({ data: [{ id: 1 }] }, 'categories'));
    state = signalReducer(state, fetchLatest.fulfilled({ data: [] }, 'latest'));
    expect(state.isLoading).toBe(true);
  });
});
