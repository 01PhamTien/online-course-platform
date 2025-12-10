import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsBoolean, IsNumber, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class FilterCategoryDto {
  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiProperty({ example: true, required: false })
  @Type(() => Boolean)
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({ example: 1, required: false })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  parentId?: number;

  @ApiProperty({ example: false, required: false })
  @Type(() => Boolean)
  @IsOptional()
  includeChildren?: boolean = false;

  @ApiProperty({ example: false, required: false })
  @Type(() => Boolean)
  @IsOptional()
  includeCourses?: boolean = false;
}