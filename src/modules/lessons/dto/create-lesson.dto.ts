import { IsString, IsEnum, IsOptional, IsNumber, IsBoolean, IsUrl, Min, IsInt } from 'class-validator';
import { LessonType, LessonStatus } from '../enums/lesson.enum'; // Import LessonStatus
import { Type } from 'class-transformer';

export class CreateLessonDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(LessonType)
  type: LessonType;

  @IsOptional()
  @IsEnum(LessonStatus)
  status?: LessonStatus; // Thêm status

  @IsOptional()
  @IsUrl()
  videoUrl?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  duration?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  orderIndex?: number;

  @IsOptional()
  @IsBoolean()
  isFree?: boolean;

  @IsInt()
  @Type(() => Number)
  sectionId: number;
}