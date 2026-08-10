import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { PrismaService } from '../prisma/prisma.service';
import { haversineDistanceKm } from './utils/distance';
import { Incident } from '@prisma/client';

interface TomTomRouteResponse {
  routes: {
    summary: {
      travelTimeInSeconds: number;
      trafficDelayInSeconds: number;
    };
  }[];
}

@Injectable()
export class TripsService {
  constructor(
    private readonly httpService: HttpService,
    private readonly prismaService: PrismaService,
  ) {}
  getStatus(): string {
    return 'Trips service is running!';
  }

  async getEta(
    originLat: number,
    originLong: number,
    destLat: number,
    destLong: number,
  ) {
    const url = `https://api.tomtom.com/routing/1/calculateRoute/${originLat},${originLong}:${destLat},${destLong}/json?traffic=true&key=${process.env.TOMTOM_KEY}`;
    console.log('TOMTOM_KEY:', process.env.TOMTOM_KEY);
    const response = (await firstValueFrom(this.httpService.get(url)))
      .data as TomTomRouteResponse;
    const val = response.routes[0].summary;
    return {
      travelTimeInSeconds: val.travelTimeInSeconds,
      delayTimeInSeconds: val.trafficDelayInSeconds,
    };
  }

  async createIncident(incident: CreateIncidentDto) {
    return this.prismaService.incident.create({
      data: incident,
    });
  }

  async getNearByIncidents(lat: number, long: number, radius?: number) {
    const allIncidents = await this.prismaService.incident.findMany();
    const filteresIncidents = allIncidents.filter((incident) => {
      const distance = haversineDistanceKm(
        lat,
        long,
        incident.latitude,
        incident.longitude,
      );
      if (radius !== undefined) {
        return distance <= radius;
      }
      return true;
    });
    return filteresIncidents;
  }

  async getAdjustedEta(
    originLat: number,
    originLong: number,
    destLat: number,
    destLong: number,
  ) {
    const eta = await this.getEta(originLat, originLong, destLat, destLong);
    const nearbyIncidents = await this.getNearByIncidents(
      Number(originLat),
      Number(originLong),
      2,
    );
    const destinationIncidents = await this.getNearByIncidents(
      Number(destLat),
      Number(destLong),
      2,
    );
    const allIncidents = [...nearbyIncidents, ...destinationIncidents];
    const uniqueIncidents = new Map<string, Incident>();
    allIncidents.forEach((incident) => {
      const key = incident.id;
      if (!uniqueIncidents.has(key)) {
        uniqueIncidents.set(key, incident);
      }
    });
    const filteredIncidents: Incident[] = Array.from(uniqueIncidents.values());
    const delayFromIncidents = filteredIncidents.reduce((acc, incident) => {
      if (incident.type === 'flooding') {
        return acc + 300; // 5 minutes
      } else if (incident.type === 'accident') {
        return acc + 600; // 10 minutes
      } else if (incident.type === 'checkpoint') {
        return acc + 120; // 2 minutes
      }
      return acc;
    }, 0);
    return {
      travelTimeInSeconds: eta.travelTimeInSeconds,
      estTravelTime:
        eta.delayTimeInSeconds + delayFromIncidents + eta.travelTimeInSeconds,
      incidents: filteredIncidents.map((incident) => ({
        type: incident.type,
        latitude: incident.latitude,
        longitude: incident.longitude,
      })),
    };
  }
}
