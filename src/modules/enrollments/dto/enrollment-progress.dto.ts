import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, Min, Max } from 'class-validator';

export class EnrollmentProgressDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  lessonId: number;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  isCompleted?: boolean = true;

  @ApiProperty({ example: 300, required: false, description: 'Video position in seconds' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  lastPosition?: number;
}