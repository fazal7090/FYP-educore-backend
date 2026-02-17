import { utilities as nestWinstonModuleUtilities } from 'nest-winston';
import * as winston from 'winston';

const addTimestampToMessage = winston.format((info) => {
  if (info.timestamp) info.message = `${info.timestamp} ${info.message}`;
  return info;
});

export const winstonConfig = {
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }), // route-hit time
        addTimestampToMessage(),
        nestWinstonModuleUtilities.format.nestLike('Educational Platform', {
          prettyPrint: true,
          colors: true,       // optional
          // processId: true,  // optional (if you want PID)
          // appName: true,    // optional (if you want app name repeated)
        }),
      ),
    }),

    // File logs
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
    }),
    new winston.transports.File({
      filename: 'logs/app.log',
      format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
    }),
  ],
};
