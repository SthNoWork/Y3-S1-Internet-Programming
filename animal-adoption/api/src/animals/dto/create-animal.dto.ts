import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Min,
} from 'class-validator';

export class CreateAnimalDto {
  @ApiProperty({ example: 'Bella' })
  @IsNotEmpty({ message: 'Animal name is required' })
  @IsString()
  name: string;

  @ApiProperty({ example: '2023-08-15' })
  @IsNotEmpty({ message: 'Birth date is required' })
  @IsDateString(
    {},
    { message: 'Birth date must be a valid ISO date string (YYYY-MM-DD)' },
  )
  birthDate: string;

  @ApiProperty({ enum: ['male', 'female'] })
  @IsNotEmpty()
  @IsIn(['male', 'female'], { message: 'Gender must be male or female' })
  gender: string;

  @ApiPropertyOptional({ enum: ['available', 'pending', 'adopted'] })
  @IsOptional()
  @IsIn(['available', 'pending', 'adopted'], {
    message: 'Status must be available, pending, or adopted',
  })
  status?: string;

  @ApiProperty()
  @IsNotEmpty({ message: 'Description is required' })
  @IsString()
  description: string;

  @ApiProperty()
  @IsNotEmpty({ message: 'Adoption requirement is required' })
  @IsString()
  requirement: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  accountId?: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  speciesId: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({}, { message: 'Thumbnail URL must be a valid URL' })
  thumbnailUrl?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUrl({}, { each: true, message: 'Each image URL must be a valid URL' })
  imageUrls?: string[];

  @ApiPropertyOptional({ type: [Number], example: [1, 2] })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  categoryIds?: number[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isVaccinated?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isNeutered?: boolean;
}
