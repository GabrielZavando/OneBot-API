import { ApiProperty } from '@nestjs/swagger';
import { IsArray, ArrayNotEmpty, IsIn } from 'class-validator';
import { ROLES, Role } from '../../common/constants';

const ROLE_VALUES: Role[] = Object.values(ROLES) as Role[];

export class UpdateRolesDto {
  @ApiProperty({ isArray: true, enum: ROLE_VALUES })
  @IsArray()
  @ArrayNotEmpty()
  @IsIn(ROLE_VALUES, { each: true })
  roles!: Role[];
}