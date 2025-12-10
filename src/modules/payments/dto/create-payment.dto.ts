import { IsInt, IsNotEmpty, IsNumber } from 'class-validator';

export class CreatePaymentDto {
  @IsInt()
  userId: number;

  @IsInt()
  courseId: number;

  @IsNumber()
  amount: number;
}
