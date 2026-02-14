import { Injectable,Logger } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    Logger.log('Info level log from AppService');
    return 'Hello World!';
    
  }
}
