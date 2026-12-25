import { waitForQuery } from '@/utils/api';

const fakeQuery = () => {
  let listener, errorListener;
  return {
    onResult: (fn) => (listener = fn),
    onError: (fn) => (errorListener = fn),
    emit: (result) => listener(result),
    fail: (error) => errorListener?.(error)
  };
};

describe('waitForQuery', () => {
  it('ignores results that are still loading', async () => {
    const query = fakeQuery();
    const promise = waitForQuery(query);
    query.emit({ loading: true, data: undefined });
    query.emit({ loading: false, data: { performance: { id: '1' } } });
    expect((await promise).data).toEqual({ performance: { id: '1' } });
  });

  it('rejects if the query fails', async () => {
    const query = fakeQuery();
    const promise = waitForQuery(query);
    query.emit({ loading: true, data: undefined });
    query.fail(new Error('Failed to fetch'));
    await expect(promise).rejects.toThrow('Failed to fetch');
  });
});
