import { utilities as nestWinstonModuleUtilities } from 'nest-winston';
import * as winston from 'winston';

export const winstonConfig = {
  transports: [
    // Console logs
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp(),
        nestWinstonModuleUtilities.format.nestLike(
          'Educational Platform', // app name
          { prettyPrint: true },
        ),
      ),
    }),

    // File logs (errors only)
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
    }),

    // File logs (all)
    new winston.transports.File({
      filename: 'logs/app.log',
    }),
  ],
};
