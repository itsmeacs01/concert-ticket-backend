import { IsEmail, MaxLength } from 'class-validator';

export class ListBookingsQueryDto {
  @IsEmail()
  @MaxLength(255)
  email!: string;
}
