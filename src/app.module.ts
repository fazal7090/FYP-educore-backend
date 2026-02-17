import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { winstonConfig } from './logger/winston.config';
import { morganMiddleware } from './logger/morgan.middleware';
import { AuthModule } from './auth/auth.module';
import { JwtModule } from '@nestjs/jwt';
import { CoursesModule } from './courses/courses.module';
import { SectionsModule } from './sections/sections.module';

@Module({
  imports: [
    WinstonModule.forRoot(winstonConfig),
    AuthModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'secret_key',
      signOptions: { expiresIn: '1d' },
      global: true
    }),
    CoursesModule,
    SectionsModule,
  ]
  ,
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    const logger = winston.createLogger(winstonConfig);
        
    consumer
      .apply(morganMiddleware(logger))
      .forRoutes('*');
  }
}
