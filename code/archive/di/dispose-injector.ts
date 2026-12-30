import { createInjector, type Injector } from 'typed-inject';

import { Logger } from './logger.ts';
import { QueueLogger } from './queue-logger.ts';
import { Request } from './request.ts';
import { Url } from './url.ts';

const createRootInjector = (): Injector => createInjector();

const createChildInjector = (injector: Injector) =>
  injector
    .provideValue(Url.token, 'https://example.com')
    .provideFactory(Request.token, Request.create)
    .provideClass(Logger.token, QueueLogger);

export { createRootInjector, createChildInjector };
