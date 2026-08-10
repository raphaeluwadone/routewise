import { IsNumber, IsIn } from 'class-validator';

export class CreateIncidentDto {
  @IsIn(['flooding', 'accident', 'checkpoint'])
  type: string;

  @IsNumber()
  latitude: number;

  @IsNumber()
  longitude: number;
}
