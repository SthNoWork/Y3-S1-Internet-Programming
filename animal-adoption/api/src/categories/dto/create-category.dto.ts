import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Good with Kids' })
  @IsNotEmpty({ message: 'Category name is required' })
  @IsString()
  name: string;
}
