import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../common/constants';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @ApiOperation({ summary: 'Crear usuario (admin)' })
  @ApiBody({ type: CreateUserDto })
  @Auth({ roles: [ROLES.Admin] }) // Alta manual: restringida a Admin
  async create(@Body() body: CreateUserDto) {
    const { uid, ...data } = body;
    return this.usersService.create(uid, body);
  }

  @Get(':id')
  @Auth({ roles: [ROLES.Admin, ROLES.Editor] }) // Solo admin y editor
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @Auth({ roles: [ROLES.Admin], ownership: 'id' })
  async update(@Param('id') id: string, @Body() body: Record<string, any>) {
    return this.usersService.update(id, body);
  }

  @Delete(':id')
  @Auth({ roles: [ROLES.Admin] }) // Solo admin
  async remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
