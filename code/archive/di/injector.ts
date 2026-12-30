import { createInjector } from 'typed-inject';

import { Logger } from './logger.ts';
import { Request } from './request.ts';
import { Url } from './url.ts';


const createAppInjector = 
  () => createInjector()
    .provideValue(Url.token, 'https://example.com')
    .provideFactory(Request.token, Request.create)
    .provideFactory(Logger.token, Logger.create);

export { createAppInjector };
