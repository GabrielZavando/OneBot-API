import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { ROLES, Role } from '../../common/constants';

const ROLE_VALUES: Role[] = Object.values(ROLES) as Role[];

export class RoleDto {
  @ApiProperty({ enum: ROLE_VALUES })
  @IsIn(ROLE_VALUES)
  role!: Role;
}