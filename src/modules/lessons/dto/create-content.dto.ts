import { IsString, IsOptional, IsNumber, Min, IsInt } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateContentDto {
  @IsString()
  title: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  orderIndex?: number;

  @IsInt()
  @Type(() => Number)
  lessonId: number;
}