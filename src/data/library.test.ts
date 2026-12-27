import { describe, expect, it, vi } from 'vitest';
import type { PackId } from '../types';
import { createLibrary } from './library';

const setup = (loaders: Partial<Record<PackId, () => Promise<object>>>) => {
  const callbacks = { onReady: vi.fn(), onFailed: vi.fn() };
  return { ...callbacks, library: createLibrary(callbacks, loaders) };
};

describe('createLibrary', () => {
  it('loads each pack once, however often it is needed', async () => {
    const pages = vi.fn(async () => ({ pages: {} }));
    const { library, onReady } = setup({ pages });
    library.need(['pages']);
    library.need(['pages']);
    await library.loadRest();
    expect(pages).toHaveBeenCalledOnce();
    expect(onReady).toHaveBeenCalledExactlyOnceWith('pages', { pages: {} });
  });

  it('reports a pack that does not arrive, and tries again when it is needed again', async () => {
    const learn = vi.fn<() => Promise<object>>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ tours: [] });
    const { library, onReady, onFailed } = setup({ learn });
    library.need(['learn']);
    await vi.waitFor(() => expect(onFailed).toHaveBeenCalledWith('learn'));
    library.need(['learn']);
    await vi.waitFor(() => expect(onReady).toHaveBeenCalledWith('learn', { tours: [] }));
  });

  it('stays silent when a pack that nobody waits for fails, and leaves the rest alone', async () => {
    const questions = vi.fn(async () => ({}));
    const { library, onReady, onFailed } = setup({ pages: () => Promise.reject(new Error('offline')), questions });
    await library.loadRest();
    expect(onFailed).not.toHaveBeenCalled();
    expect(onReady).not.toHaveBeenCalled();
    expect(questions).not.toHaveBeenCalled();
  });
});
