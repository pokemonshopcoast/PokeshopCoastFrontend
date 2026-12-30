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

  it('un dato compartido que agotó los reintentos no vuelve a esperar en cada página, hasta que responde', async () => {
    vi.stubEnv('NEXT_PHASE', 'phase-production-build');
    const load = vi.fn().mockRejectedValue(new Error('503'));
    const page = async () => {
      load.mockClear();
      const result = loadForPage('recargo', load, { shared: true });
      await vi.runAllTimersAsync();
      return [await result, load.mock.calls.length];
    };
    expect(await page()).toEqual([FAILED, 3]);
    expect(await page()).toEqual([FAILED, 1]);
    expect(console.error).toHaveBeenLastCalledWith(expect.stringMatching(/"recargo".*1 minuto/), '503');
    load.mockResolvedValue('ok');
    expect(await page()).toEqual(['ok', 1]);
    load.mockRejectedValue(new Error('503'));
    expect(await page()).toEqual([FAILED, 3]); // volvió a fallar: reintenta de nuevo
  });

  it('la configuración del sitio se reintenta en el build y en una visita no espera', async () => {
    const { getSiteStatus } = await import('@/services/site/siteStatus');
    const fetched = vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('red')).mockResolvedValue({ ok: true, json: async () => ({ top_banner_message: 'Hola' }) });
    expect((await getSiteStatus()).isActive).toBe(true); // falla abierto
    expect(fetched).toHaveBeenCalledTimes(1);
    vi.stubEnv('NEXT_PHASE', 'phase-production-build');
    fetched.mockRejectedValueOnce(new Error('red'));
    const status = getSiteStatus();
    await vi.runAllTimersAsync();
    expect((await status).topBannerMessage).toBe('Hola');
  });
});
