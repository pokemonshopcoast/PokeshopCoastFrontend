import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FAILED, loadForPage } from '@/services/cache/pageLife';

describe('loadForPage', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.spyOn(console, 'error').mockImplementation(() => {}); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

  it('en una visita, un error no espera: la página sale con su esqueleto', async () => {
    const load = vi.fn().mockRejectedValue(new Error('503'));
    expect(await loadForPage('x', load)).toBe(FAILED);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('en el build, un error pasajero se reintenta', async () => {
    vi.stubEnv('NEXT_PHASE', 'phase-production-build');
    const load = vi.fn().mockRejectedValueOnce(new Error('503')).mockRejectedValueOnce(new Error('503')).mockResolvedValue('ok');
    const result = loadForPage('x', load);
    await vi.runAllTimersAsync();
    expect(await result).toBe('ok');
  });
});
