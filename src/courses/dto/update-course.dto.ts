import { CourseStatus } from '../../generated/client.js';

import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Min,
} from 'class-validator';

export class UpdateCourseDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsUrl()
  thumbnailUrl?: string | null;

  @IsOptional()
  @IsString()
  language?: string | null;

  @IsOptional()
  @IsString()
  level?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  priceCents?: number | null;

  @IsOptional()
  @IsEnum(CourseStatus)
  status?: CourseStatus;
}