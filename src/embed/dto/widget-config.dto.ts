import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsIn, IsHexColor, ValidateNested, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class WidgetStylesDto {
  @ApiPropertyOptional({ 
    example: '#007bff',
    description: 'Color principal del widget en formato hex'
  })
  @IsOptional()
  @IsHexColor()
  primaryColor?: string;

  @ApiPropertyOptional({ 
    example: '#ffffff',
    description: 'Color secundario del widget en formato hex'
  })
  @IsOptional()
  @IsHexColor()
  secondaryColor?: string;

  @ApiPropertyOptional({ 
    example: '#28a745',
    description: 'Color de acento del widget en formato hex'
  })
  @IsOptional()
  @IsHexColor()
  accentColor?: string;

  @ApiPropertyOptional({ 
    example: '#f8f9fa',
    description: 'Color de fondo del chat en formato hex'
  })
  @IsOptional()
  @IsHexColor()
  backgroundColor?: string;

  @ApiPropertyOptional({ 
    example: '#333333',
    description: 'Color del texto en formato hex'
  })
  @IsOptional()
  @IsHexColor()
  textColor?: string;

  @ApiPropertyOptional({ 
    example: 'Roboto, sans-serif',
    description: 'Familia de fuente para el widget'
  })
  @IsOptional()
  @IsString()
  fontFamily?: string;

  @ApiPropertyOptional({ 
    example: 14,
    description: 'Tamaño de fuente base en pixels',
    minimum: 10,
    maximum: 20
  })
  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(20)
  fontSize?: number;

  @ApiPropertyOptional({ 
    example: 12,
    description: 'Radio de borde en pixels',
    minimum: 0,
    maximum: 50
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(50)
  borderRadius?: number;

  @ApiPropertyOptional({ 
    example: '0 4px 16px rgba(0,0,0,0.15)',
    description: 'Sombra del widget (CSS box-shadow)'
  })
  @IsOptional()
  @IsString()
  boxShadow?: string;
}

export class WidgetPositionDto {
  @ApiProperty({ 
    example: 'bottom-right',
    description: 'Posición del widget en la pantalla',
    enum: ['bottom-right', 'bottom-left', 'top-right', 'top-left', 'center-right', 'center-left']
  })
  @IsString()
  @IsIn(['bottom-right', 'bottom-left', 'top-right', 'top-left', 'center-right', 'center-left'])
  position: string;

  @ApiPropertyOptional({ 
    example: 20,
    description: 'Margen desde el borde horizontal en pixels',
    minimum: 10,
    maximum: 100
  })
  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(100)
  marginX?: number;

  @ApiPropertyOptional({ 
    example: 20,
    description: 'Margen desde el borde vertical en pixels',
    minimum: 10,
    maximum: 100
  })
  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(100)
  marginY?: number;

  @ApiPropertyOptional({ 
    example: 60,
    description: 'Tamaño de la burbuja en pixels',
    minimum: 40,
    maximum: 80
  })
  @IsOptional()
  @IsNumber()
  @Min(40)
  @Max(80)
  bubbleSize?: number;
}

export class WidgetBehaviorDto {
  @ApiPropertyOptional({ 
    example: '¡Hola! ¿En qué puedo ayudarte?',
    description: 'Mensaje de bienvenida automático'
  })
  @IsOptional()
  @IsString()
  welcomeMessage?: string;

  @ApiPropertyOptional({ 
    example: 'Escribe tu mensaje...',
    description: 'Placeholder del input de mensaje'
  })
  @IsOptional()
  @IsString()
  placeholder?: string;

  @ApiPropertyOptional({ 
    example: true,
    description: 'Si debe mostrar el avatar en la burbuja'
  })
  @IsOptional()
  @IsBoolean()
  showAvatar?: boolean;

  @ApiPropertyOptional({ 
    example: true,
    description: 'Si debe auto-abrir al cargar la página'
  })
  @IsOptional()
  @IsBoolean()
  autoOpen?: boolean;

  @ApiPropertyOptional({ 
    example: 2000,
    description: 'Delay en ms antes de mostrar mensaje de bienvenida',
    minimum: 0,
    maximum: 10000
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10000)
  welcomeDelay?: number;

  @ApiPropertyOptional({ 
    example: true,
    description: 'Si debe mostrar indicador de "escribiendo..."'
  })
  @IsOptional()
  @IsBoolean()
  showTypingIndicator?: boolean;

  @ApiPropertyOptional({ 
    example: true,
    description: 'Si debe reproducir sonidos de notificación'
  })
  @IsOptional()
  @IsBoolean()
  enableSounds?: boolean;
}

export class WidgetSizeDto {
  @ApiPropertyOptional({ 
    example: 350,
    description: 'Ancho del chat en pixels',
    minimum: 280,
    maximum: 500
  })
  @IsOptional()
  @IsNumber()
  @Min(280)
  @Max(500)
  chatWidth?: number;

  @ApiPropertyOptional({ 
    example: 500,
    description: 'Altura del chat en pixels',
    minimum: 400,
    maximum: 700
  })
  @IsOptional()
  @IsNumber()
  @Min(400)
  @Max(700)
  chatHeight?: number;

  @ApiPropertyOptional({ 
    example: true,
    description: 'Si debe ser responsive en móviles'
  })
  @IsOptional()
  @IsBoolean()
  responsive?: boolean;
}

export class CreateWidgetConfigDto {
  @ApiProperty({ type: WidgetStylesDto })
  @ValidateNested()
  @Type(() => WidgetStylesDto)
  styles: WidgetStylesDto;

  @ApiProperty({ type: WidgetPositionDto })
  @ValidateNested()
  @Type(() => WidgetPositionDto)
  position: WidgetPositionDto;

  @ApiProperty({ type: WidgetBehaviorDto })
  @ValidateNested()
  @Type(() => WidgetBehaviorDto)
  behavior: WidgetBehaviorDto;

  @ApiProperty({ type: WidgetSizeDto })
  @ValidateNested()
  @Type(() => WidgetSizeDto)
  size: WidgetSizeDto;

  @ApiPropertyOptional({ 
    example: true,
    description: 'Si el widget está activo'
  })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

export class UpdateWidgetConfigDto extends CreateWidgetConfigDto {}
