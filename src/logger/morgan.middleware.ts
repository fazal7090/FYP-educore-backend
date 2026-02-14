import  morgan from 'morgan';
import { Logger } from 'winston';

export function morganMiddleware(logger: Logger) {
  return morgan('combined', {
    stream: {
      write: (message: string) => {
        logger.info(message.trim());
      },
    },
  });
}