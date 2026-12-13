import { IsInt, IsOptional, Min } from 'class-validator';

export class CreateTicketTierDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  capacity?: number;
}
