import { 
  IsString, 
  IsNotEmpty,
  MinLength,
  MaxLength
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO simplificado para crear un bot.
 * Solo requiere el nombre, todos los demás campos se asignan por defecto.
 * Los campos adicionales (perfiles, configuración) se agregan mediante UPDATE.
 */
export class CreateBotDto {
  @ApiProperty({ 
    description: 'Nombre del bot', 
    minLength: 2, 
    maxLength: 100, 
    example: 'Mi Asistente de Ventas' 
  })
  @IsString()
  @IsNotEmpty({ message: 'El nombre es requerido' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(100, { message: 'El nombre no puede superar los 100 caracteres' })
  @Transform(({ value }) => value?.trim())
  name: string;
}