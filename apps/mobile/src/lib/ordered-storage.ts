export type KeyValueStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<unknown>;
  removeItem: (key: string) => Promise<unknown>;
};

/**
 * Makes each write wait for the one before it. SQLite runs every call on its own background
 * thread, so without this two quick saves can land in the wrong order and bring back the older one.
 */
export function withOrderedWrites(storage: KeyValueStorage) {
  let lastWrite: Promise<unknown> = Promise.resolve();

  const inTurn = async (write: () => Promise<unknown>): Promise<void> => {
    const current = lastWrite.then(write);
    lastWrite = current.catch(() => undefined);
    await current;
  };

  return {
    getItem: (key: string) => storage.getItem(key),
    setItem: (key: string, value: string) => inTurn(() => storage.setItem(key, value)),
    removeItem: (key: string) => inTurn(() => storage.removeItem(key)),
  };
}
