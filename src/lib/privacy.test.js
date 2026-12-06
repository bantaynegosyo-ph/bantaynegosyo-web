// Integration checks for privacy settings (docs/lead-form-test-plan.md, "Integration > Privacy/build").
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearDeviceData, PRIVACY, privacyPlaceholders } from './privacy.js';
import config from '../../vite.config.js';

const plugin = config.plugins.flat().find((p) => p?.name === 'privacy-placeholder-warning');
const runPlugin = () => {
  const ctx = { warn: vi.fn(), error: vi.fn() };
  plugin.buildStart.call(ctx);
  return ctx;
};

afterEach(() => {
  delete process.env.CONTEXT;
});

describe('privacy placeholder build check', () => {
  it.runIf(privacyPlaceholders().length > 0)('fails a production build while placeholders remain', () => {
    process.env.CONTEXT = 'production';
    const ctx = runPlugin();
    expect(ctx.error).toHaveBeenCalledWith(expect.stringMatching(/placeholders/));
  });

  it.runIf(privacyPlaceholders().length > 0)('only warns on deploy previews and local builds', () => {
    for (const context of ['deploy-preview', 'branch-deploy', undefined]) {
      if (context) process.env.CONTEXT = context;
      else delete process.env.CONTEXT;
      const ctx = runPlugin();
      expect(ctx.error).not.toHaveBeenCalled();
      expect(ctx.warn).toHaveBeenCalled();
    }
  });

  it('is silent once both values are real', () => {
    expect(privacyPlaceholders({ controller: 'Acme Inc.', email: 'privacy@acme.ph' })).toEqual([]);
    expect(Object.keys(PRIVACY).sort()).toEqual(['controller', 'email']);
  });
});

describe('clearDeviceData', () => {
  const fakeStorage = (entries) => {
    const m = new Map(Object.entries(entries));
    return {
      get length() {
        return m.size;
      },
      key: (i) => [...m.keys()][i] ?? null,
      removeItem: (k) => m.delete(k),
      map: m,
    };
  };

  it('removes every bn_ key and nothing else', () => {
    const s = fakeStorage({ bn_v2_closure: '{}', bn_v2_contact: '{}', bn_v2_leads_sent: '{}', bn_v2_last_step: '{}', other_app: 'x' });
    expect(clearDeviceData(s)).toBe(4);
    expect([...s.map.keys()]).toEqual(['other_app']);
  });

  it('reports blocked storage instead of throwing', () => {
    const blocked = {
      get length() {
        throw new Error('blocked');
      },
    };
    expect(clearDeviceData(blocked)).toBe(-1);
  });
});
