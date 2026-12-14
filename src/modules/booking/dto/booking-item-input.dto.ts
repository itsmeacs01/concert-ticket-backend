import { IsInt, IsUUID, Max, Min } from 'class-validator';


const MAX_QUANTITY_PER_TIER = 50;

export class BookingItemInputDto {
  @IsUUID()
  tierId!: string;

  @IsInt()
  @Min(1)
  @Max(MAX_QUANTITY_PER_TIER)
  quantity!: number;
}
