import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const run = (...args: string[]) => {
  const script = fileURLToPath(new URL('./register-product.ts', import.meta.url));
  return spawnSync(process.execPath, ['--import', 'tsx', script, ...args], {
    encoding: 'utf8',
    env: { ...process.env, DATABASE_URL: undefined, FORCE_COLOR: '0' },
  });
};

describe('商品登録コマンド', () => {
  it('数字だけの商品名でも先頭のゼロを維持して登録する', () => {
    const result = run('--name', '007', '--price', '123');

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('ProductRegistered');
    expect(result.stdout).toContain("name: '007'");
    expect(result.stdout).toContain('price: 123');
  });

  it('価格を省略すると引数エラーで終了する', () => {
    const result = run('--name', 'Banana');

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('price');
    expect(result.stdout).toBe('');
  });

  it('商品名を省略すると引数エラーで終了する', () => {
    const result = run('--price', '123');

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('name');
    expect(result.stdout).toBe('');
  });
});
