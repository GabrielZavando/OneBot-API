import { validate } from 'class-validator';
import { CreateLlmProfileDto, LlmConfigDto } from './create-llm-profile.dto';
import { CreateUiProfileDto, UiConfigDto } from './create-ui-profile.dto';
import { CreateVectorstoreProfileDto, VectorstoreConfigDto } from './create-vectorstore-profile.dto';
import { UpdateLlmProfileDto } from './update-profile.dto';
import { LLM_PROVIDERS, VECTORSTORE_PROVIDERS } from '../../core/constants';

describe('Profile DTOs', () => {
  describe('CreateLlmProfileDto', () => {
    it('should validate a valid LLM profile', async () => {
      const dto = new CreateLlmProfileDto();
      dto.name = 'Test LLM Profile';
      dto.provider = LLM_PROVIDERS.OPENAI;
      dto.model = 'gpt-4o-mini';
      dto.config = new LlmConfigDto();

      const errors = await validate(dto);
      if (errors.length > 0) {
        console.log('Validation errors:', errors);
      }
      expect(errors.length).toBe(0);
    });

    it('should fail validation for missing required fields', async () => {
      const dto = new CreateLlmProfileDto();
      dto.name = '';
      dto.provider = 'invalid' as any;
      dto.model = '';
      dto.config = {} as any;

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some(e => e.property === 'name')).toBe(true);
      expect(errors.some(e => e.property === 'provider')).toBe(true);
      expect(errors.some(e => e.property === 'model')).toBe(true);
    });

    it('should validate config with custom values', async () => {
      const dto = new CreateLlmProfileDto();
      dto.name = 'Custom Config Profile';
      dto.provider = LLM_PROVIDERS.ANTHROPIC;
      dto.model = 'claude-3-sonnet-20240229';
      dto.config = new LlmConfigDto();
      dto.config.maxTokens = 8000;
      dto.config.temperature = 0.5;
      dto.config.topP = 0.9;
      dto.config.topK = 50;
      dto.config.presencePenalty = 0.1;
      dto.config.frequencyPenalty = 0.1;
      dto.config.systemPrompt = 'You are an expert assistant.';

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });

    it('should fail validation for invalid config values', async () => {
      const dto = new CreateLlmProfileDto();
      dto.name = 'Invalid Config Profile';
      dto.provider = LLM_PROVIDERS.OPENAI;
      dto.model = 'gpt-4o-mini';
      dto.config = new LlmConfigDto();
      dto.config.maxTokens = -1; // Invalid
      dto.config.temperature = 3; // Invalid
      dto.config.topP = 2; // Invalid
      dto.config.presencePenalty = 3; // Invalid
      dto.config.frequencyPenalty = -3; // Invalid
      dto.config.systemPrompt = 'a'.repeat(2001); // Too long

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should validate with optional fields', async () => {
      const dto = new CreateLlmProfileDto();
      dto.name = 'Minimal Profile';
      dto.provider = LLM_PROVIDERS.GOOGLE;
      dto.model = 'gemini-pro';
      dto.config = new LlmConfigDto();
      dto.description = 'A minimal profile';
      dto.apiKey = 'sk-test12345678901234567890';
      dto.isActive = false;

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });
  });

  describe('CreateUiProfileDto', () => {
    it('should validate a valid UI profile', async () => {
      const dto = new CreateUiProfileDto();
      dto.name = 'Test UI Profile';
      dto.config = new UiConfigDto();

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });

    it('should fail validation for invalid theme', async () => {
      const dto = new CreateUiProfileDto();
      dto.name = 'Invalid Theme Profile';
      dto.config = {
        theme: 'invalid' as any,
        primaryColor: '#007bff',
        backgroundColor: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        borderRadius: 8,
        position: 'bottom-right',
        size: 'medium',
        welcomeMessage: 'Hello!',
        placeholder: 'Type...',
        enableTyping: true,
        enableSound: true,
        customCss: '',
      };

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('CreateVectorstoreProfileDto', () => {
    it('should validate a valid vectorstore profile', async () => {
      const dto = new CreateVectorstoreProfileDto();
      dto.name = 'Test Vectorstore Profile';
      dto.provider = VECTORSTORE_PROVIDERS.QDRANT;
      dto.config = new VectorstoreConfigDto();

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });

    it('should fail validation for invalid dimension', async () => {
      const dto = new CreateVectorstoreProfileDto();
      dto.name = 'Invalid Dimension Profile';
      dto.provider = VECTORSTORE_PROVIDERS.PINECONE;
      dto.config = {
        collectionName: 'test-collection',
        dimensions: -1,
        metric: 'cosine',
        topK: 10,
        scoreThreshold: 0.7,
      };

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('UpdateLlmProfileDto', () => {
    it('should validate with at least one field', async () => {
      const dto = new UpdateLlmProfileDto();
      dto.name = 'Updated Name';

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });

    it('should validate partial updates', async () => {
      const dto = new UpdateLlmProfileDto();
      dto.provider = LLM_PROVIDERS.ANTHROPIC;

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });

    it('should validate both fields', async () => {
      const dto = new UpdateLlmProfileDto();
      dto.name = 'Updated Name';
      dto.model = 'claude-3-sonnet-20240229';

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });
  });
});