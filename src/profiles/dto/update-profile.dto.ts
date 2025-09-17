import { PartialType } from '@nestjs/mapped-types';
import { CreateLlmProfileDto } from './create-llm-profile.dto';
import { CreateVectorstoreProfileDto } from './create-vectorstore-profile.dto';
import { CreateUiProfileDto } from './create-ui-profile.dto';

export class UpdateLlmProfileDto extends PartialType(CreateLlmProfileDto) {}

export class UpdateVectorstoreProfileDto extends PartialType(CreateVectorstoreProfileDto) {}

export class UpdateUiProfileDto extends PartialType(CreateUiProfileDto) {}