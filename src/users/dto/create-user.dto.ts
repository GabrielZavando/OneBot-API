/**
 * DTO para crear/guardar un usuario en Firestore después de la autenticación
 * Contiene los campos básicos que guardaremos desde el servidor.
 */
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  /** UID del usuario en Firebase Auth (usado como id de documento) */
  @ApiProperty({ description: 'UID del usuario en Firebase Auth', example: 'uid_123' })
  @IsString()
  @IsNotEmpty()
  uid: string;

  /** Correo electrónico del usuario */
  @ApiProperty({ description: 'Correo electrónico del usuario', example: 'user@example.com' })
  @IsEmail()
  email: string;

  /** Nombre para mostrar */
  @ApiProperty({ description: 'Nombre para mostrar', required: false, nullable: true, example: 'Jane Doe' })
  @IsOptional()
  @IsString()
  displayName?: string | null;

  /** URL de la foto de perfil (opcional) */
  @ApiProperty({ description: 'URL de la foto de perfil', required: false, nullable: true, example: 'https://example.com/photo.jpg' })
  @IsOptional()
  @IsString()
  photoURL?: string | null;

  /** Proveedor de autenticación (password, google, facebook, etc.) */
  @ApiProperty({ description: 'Proveedor de autenticación', required: false, nullable: true, example: 'password' })
  @IsOptional()
  @IsString()
  provider?: string | null;

  /** Roles del usuario */
  @ApiProperty({
    description: 'Roles del usuario',
    required: false,
    isArray: true,
    enum: ['user_rol', 'edit_rol', 'admin_rol'],
    example: ['user_rol'],
  })
  @IsOptional()
  @IsEnum(['user_rol', 'edit_rol', 'admin_rol'], { each: true })
  roles?: ('user_rol' | 'edit_rol' | 'admin_rol')[]; // Lista de roles asignados al usuario
}
