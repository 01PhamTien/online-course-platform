import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsString, Min, Max } from 'class-validator';
import { EnrollmentStatus } from '../enums/enrollment.enum';

export class UpdateEnrollmentDto {
  @ApiProperty({ enum: EnrollmentStatus, required: false })
  @IsEnum(EnrollmentStatus)
  @IsOptional()
  status?: EnrollmentStatus;

  @ApiProperty({ example: 75.5, minimum: 0, maximum: 100, required: false })
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  progressPercentage?: number;

  @ApiProperty({ example: [1, 2, 3], required: false })
  @IsOptional()
  completedLessonIds?: number[];

  @ApiProperty({ example: 'Updated notes', required: false })
  @IsString()
  @IsOptional()
  notes?: string;
}