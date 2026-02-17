
import {
  IsString,
  IsOptional,
  IsInt,
  Min,
  IsUrl,
} from 'class-validator';

export class CreateSectionDto {
  @IsString()
  title: string;

  @IsInt()
  @IsOptional()
  order: number;

}