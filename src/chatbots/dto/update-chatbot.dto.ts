import { PartialType, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateChatbotDto, ChatbotUiDto } from './create-chatbot.dto';
import { IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateChatbotDto extends PartialType(CreateChatbotDto) {
	@ApiPropertyOptional({
		type: ChatbotUiDto,
		description: 'Actualizar parcialmente la configuración de UI del widget',
		example: { primaryColor: '#10b981', width: 380, rounded: false }
	})
	@IsOptional()
	@ValidateNested()
	@Type(() => ChatbotUiDto)
	ui?: ChatbotUiDto;

	@ApiPropertyOptional({
		example: 'https://example.com/new-avatar.png',
		description: 'URL del avatar (si no se sube archivo)'
	})
	@IsOptional()
	@IsString()
	avatar?: string;
}
