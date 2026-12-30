// 11.2.1 組み立てる側: 名札と部品を結びつけて登録する
import { createInjector } from 'typed-inject';

import { Logger } from './logger.ts';
import { Request } from './request.ts';
import { Url } from './url.ts';

// TODO: createAppInjector（createInjector() に続けて、Url、Request、Logger を登録して返す）
//       値を登録するのは provideValue、作り方を登録するのは provideFactory

// TODO: export
