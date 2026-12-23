import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service.js';

@Controller()
@ApiTags('status')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Comprobar que la API responde' })
  @ApiOkResponse({
    description: 'La API está disponible.',
    type: String,
  })
  getHello(): string {
    return this.appService.getHello();
  }
}
