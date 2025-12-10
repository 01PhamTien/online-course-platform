import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, IsEnum, IsBoolean, Min, MaxLength } from 'class-validator';
import { CourseStatus, CourseLevel } from '../enums/course.enum';

export class CreateCourseDto {
  @ApiProperty({ example: 'React Native từ Zero đến Hero' })
  @IsString()
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: 'Khóa học React Native toàn diện cho người mới bắt đầu', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'Học React Native từ cơ bản đến nâng cao', required: false })
  @IsString()
  @IsOptional()
  shortDescription?: string;

  @ApiProperty({ example: 'https://example.com/thumbnail.jpg', required: false })
  @IsString()
  @IsOptional()
  thumbnailUrl?: string;

  @ApiProperty({ example: 499000, required: false, default: 0 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  price?: number = 0;

  @ApiProperty({ example: 299000, required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  discountPrice?: number;

  @ApiProperty({ example: false, required: false })
  @IsBoolean()
  @IsOptional()
  isFree?: boolean = false;

  @ApiProperty({ enum: CourseStatus, example: CourseStatus.DRAFT, required: false })
  @IsEnum(CourseStatus)
  @IsOptional()
  status?: CourseStatus = CourseStatus.DRAFT;

  @ApiProperty({ enum: CourseLevel, example: CourseLevel.BEGINNER, required: false })
  @IsEnum(CourseLevel)
  @IsOptional()
  level?: CourseLevel = CourseLevel.BEGINNER;

  @ApiProperty({ example: 25.5, required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  totalHours?: number = 0;

  @ApiProperty({ example: 'react-native-tu-zero-den-hero', required: false })
  @IsString()
  @IsOptional()
  slug?: string;
}