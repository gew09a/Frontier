import { describe, expect, it, vi } from 'vitest';
import type { CreateModule, GameContext, GameModule } from '../src/contracts.ts';
import { createModuleHost } from '../src/game/moduleHost.ts';

const ctx = {} as GameContext;
const good = () => { const m = { update: vi.fn(), dispose: vi.fn() } satisfies GameModule; return { m, create: (() => m) as CreateModule }; };

describe('module host', () => {
  it('a module that cannot start is reported and left out; the others run', () => {
    const report = vi.fn(), a = good(), b = good(), host = createModuleHost(report);
    const createAudio: CreateModule = () => { throw new Error('unexpected sound card'); };
    expect(() => host.mount([a.create, createAudio, b.create], ctx)).not.toThrow();
    host.update(0.016, 1);
    expect(host.mounted).toBe(2);
    expect(a.m.update).toHaveBeenCalledOnce();
    expect(b.m.update).toHaveBeenCalledOnce();
    expect(report).toHaveBeenCalledOnce();
    expect(String(report.mock.calls[0]![0])).toContain('createAudio');
  });

  it('a module that throws in every frame neither stops the frame nor floods the console', () => {
    const report = vi.fn(), last = good(), host = createModuleHost(report);
    let text = 'first';
    host.mount([() => ({ update() { throw new Error(text); }, dispose() {} }), last.create], ctx);
    for (let i = 0; i < 100; i++) host.update(0.016, i);
    expect(last.m.update).toHaveBeenCalledTimes(100);
    expect(report).toHaveBeenCalledTimes(1);
    text = 'something else';
    host.update(0.016, 101);
    expect(report).toHaveBeenCalledTimes(2);
  });

  it('closes everything, even past a module that refuses, and can start again', () => {
    const a = good(), host = createModuleHost(() => {});
    const list: CreateModule[] = [() => ({ update() {}, dispose() { throw new Error('no'); } }), a.create];
    host.mount(list, ctx);
    host.mount(list, ctx);
    expect(host.mounted).toBe(2);
    host.unmount();
    expect(a.m.dispose).toHaveBeenCalledOnce();
    expect(host.mounted).toBe(0);
    host.mount(list, ctx);
    expect(host.mounted).toBe(2);
  });
});
