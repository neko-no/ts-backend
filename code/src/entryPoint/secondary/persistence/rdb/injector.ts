import type { Injector } from 'typed-inject';

import type { DatabaseUrl } from '../../../../adapter/secondary/persistence/rdb/database-url.ts';
import type { PersistencePortInjector } from '../injector.ts';

// 11.3.2 DB 版: 切り替えの形だけを用意している。
// 第13章で RDB アダプターを実装したら、ここで4つの部品を登録する。
const create = (
  _rootInjector: Injector,
  _databaseUrl: DatabaseUrl,
): PersistencePortInjector => {
  throw new Error('RDB アダプターは未実装です（第13章で実装します）');
};

const RdbAdapterInjector = {
  create,
} as const;

export { RdbAdapterInjector };
