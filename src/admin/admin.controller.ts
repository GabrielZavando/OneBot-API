import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { UpdateRolesDto } from './dto/update-roles.dto';
import { RoleDto } from './dto/role.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../common/constants';

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
@Auth({ roles: [ROLES.Admin] }) // Protege todas las rutas del controlador con rol Admin
export class AdminController {
    constructor(private readonly service: AdminService) { }

    @Get('metrics')
    @ApiOperation({ summary: 'Métricas de la plataforma (conteos básicos)' })
    metrics() {
        return this.service.metrics();
    }

    @Put('users/:uid/roles')
    @ApiOperation({ summary: 'Reemplaza completamente los roles de un usuario' })
    setRoles(@Param('uid') uid: string, @Body() dto: UpdateRolesDto) {
        return this.service.setUserRoles(uid, dto.roles);
    }

    @Post('users/:uid/roles/add')
    @ApiOperation({ summary: 'Agrega un rol a un usuario' })
    addRole(@Param('uid') uid: string, @Body() dto: RoleDto) {
        return this.service.addUserRole(uid, dto.role);
    }

    @Post('users/:uid/roles/remove')
    @ApiOperation({ summary: 'Elimina un rol de un usuario' })
    removeRole(@Param('uid') uid: string, @Body() dto: RoleDto) {
        return this.service.removeUserRole(uid, dto.role);
    }

    @Post('users/:uid/sync-claims')
    @ApiOperation({ summary: 'Sincroniza los roles del documento con los custom claims de Firebase' })
    syncClaims(@Param('uid') uid: string) {
        return this.service.syncUserClaims(uid);
    }
}