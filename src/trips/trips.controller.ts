import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  ParseFloatPipe,
  Post,
  Query,
} from '@nestjs/common';
import { TripsService } from './trips.service';
import { CreateIncidentDto } from './dto/create-incident.dto';

@Controller('trips')
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Get()
  getStatus(): string {
    return this.tripsService.getStatus();
  }

  @Get('eta')
  async getEta(
    @Query('originLat', ParseFloatPipe) originLat: number,
    @Query('originLong', ParseFloatPipe) originLong: number,
    @Query('destLat', ParseFloatPipe) destLat: number,
    @Query('destLong', ParseFloatPipe) destLong: number,
  ) {
    return this.tripsService.getEta(originLat, originLong, destLat, destLong);
  }

  @Post('incidents')
  async createIncident(@Body() dto: CreateIncidentDto) {
    return this.tripsService.createIncident(dto);
  }

  @Get('incidents/nearby')
  async getNearByIncidents(
    @Query('lat', ParseFloatPipe) lat: number,
    @Query('long', ParseFloatPipe) long: number,
    @Query('radius', new DefaultValuePipe(2), ParseFloatPipe) radius: number,
  ) {
    return this.tripsService.getNearByIncidents(lat, long, radius);
  }

  @Get('adjusted-eta')
  async getAdjustedEta(
    @Query('originLat', ParseFloatPipe) originLat: number,
    @Query('originLong', ParseFloatPipe) originLong: number,
    @Query('destLat', ParseFloatPipe) destLat: number,
    @Query('destLong', ParseFloatPipe) destLong: number,
  ) {
    return this.tripsService.getAdjustedEta(
      originLat,
      originLong,
      destLat,
      destLong,
    );
  }
}
