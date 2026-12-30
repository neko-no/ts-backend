import type { Disposable } from 'typed-inject';

import type { Logger } from './logger.ts';


class QueueLogger implements Logger, Disposable {
  private queue: Array<string> = [];

  private interval: NodeJS.Timeout;

  constructor(){
    this.interval = setInterval(()=> {
      this.flush();
    }, 100);
  }

  private flush(): void {
    if(this.queue.length > 0) {
      const logLines = this.queue.join('\n');
      console.log(logLines);
      this.queue = [];
    }
  }

  log(message: string): void {
    this.queue.push(message);
  }

  dispose(): void {
    clearInterval(this.interval);
    this.flush();
  }
}


export { QueueLogger };
