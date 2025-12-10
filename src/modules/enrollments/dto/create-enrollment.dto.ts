import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateEnrollmentDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  courseId: number;

  @ApiProperty({ example: 'Ghi chú cho enrollment', required: false })
  @IsString()
  @IsOptional()
  notes?: string;
}