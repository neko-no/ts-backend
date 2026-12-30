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

    await execute(handler)({});

    expect(error).toHaveBeenCalledWith(message);
  });
});
