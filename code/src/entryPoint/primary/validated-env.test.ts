import { describe, expect, it } from 'vitest';

import { ValidatedEnv } from './validated-env.ts';

describe('環境変数の検証', () => {
  it('DATABASE_URL がなければ、未指定のまま通す', () => {
    expect(ValidatedEnv.parse({ OTHER: 'x' }).DATABASE_URL).toBeUndefined();
  });

  it.each([
    'postgres://user:password@localhost:5432/mydb',
    'postgresql://user:password@localhost:5432/mydb',
  ])('PostgreSQL の URL を受け付ける: %s', (url) => {
    expect(ValidatedEnv.parse({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
  });

  // 空文字を「未指定」とみなすと、設定ミスのままメモリに保存してしまう
  it.each([
    '',
    'localhost:5432/mydb',
    'mysql://localhost/mydb',
    'xpostgres://localhost/mydb',
    'postgresqlx://localhost/mydb',
  ])('PostgreSQL の URL でなければ拒否する: "%s"', (url) => {
    expect(() => ValidatedEnv.parse({ DATABASE_URL: url })).toThrow(
      'PostgreSQL接続URLを指定してください',
    );
  });
});
