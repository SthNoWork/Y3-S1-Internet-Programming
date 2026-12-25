import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const ANIMAL_SORT_FIELDS = ['id', 'name', 'birthDate'] as const;
export type AnimalSortField = (typeof ANIMAL_SORT_FIELDS)[number];

export class ListAnimalsQuery {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  speciesId?: number;

  @IsOptional()
  @Matches(/^\d+(,\d+)*$/, {
    message: 'speciesIds must be comma-separated positive integers',
  })
  speciesIds?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId?: number;

  @IsOptional()
  @Matches(/^\d+(,\d+)*$/, {
    message: 'categoryIds must be comma-separated positive integers',
  })
  categoryIds?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  matchAllCategories?: 'true' | 'false' = 'true';

  @IsOptional()
  @IsString()
  @MaxLength(100)
  location?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  accountId?: number;

  @IsOptional()
  @IsIn(['available', 'pending', 'adopted'])
  status?: string;

  @IsOptional()
  @IsIn(ANIMAL_SORT_FIELDS)
  sort?: AnimalSortField = 'id';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc' = 'desc';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number = 10;
}
