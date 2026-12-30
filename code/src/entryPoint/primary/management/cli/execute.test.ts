import { createInjector } from 'typed-inject';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { execute } from './execute.ts';

describe('コマンドの実行', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['Error', new Error('登録失敗'), '登録失敗'],
    ['Error 以外の値', null, 'An unknown error occurred'],
  ])('ハンドラーが %s で失敗しても例外を外に漏らさず通知する', async (_, reason, message) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const handler = vi.fn<() => Promise<void>>().mockRejectedValue(reason);

    await execute(handler, createInjector())({});

    expect(error).toHaveBeenCalledWith(message);
  });

  it.each([
    ['成功', async () => {}],
    ['失敗', async () => { throw new Error('登録失敗'); }],
  ])('ハンドラーが%sしても、実行後に子が作った部品を破棄する', async (_, run) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const dispose = vi.fn<() => void>();
    const rootInjector = createInjector();
    const childInjector = rootInjector.provideFactory('resource', () => ({ dispose }));
    childInjector.resolve('resource');

    // execute は例外を外に漏らさないので、ハンドラーの中では記録だけして、判定は外で行う
    let disposedBeforeRun: boolean | undefined;
    await execute(async () => {
      disposedBeforeRun = dispose.mock.calls.length > 0;
      await run();
    }, rootInjector)({});

    expect(disposedBeforeRun).toBe(false);
    expect(dispose).toHaveBeenCalledOnce();
  });
});
