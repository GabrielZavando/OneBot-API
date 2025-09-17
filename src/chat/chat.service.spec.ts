import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { LoggerService } from '../core/utils/logger.service';

describe('ChatService', () => {
  let service: ChatService;
  let mockLogger: jest.Mocked<LoggerService>;

  beforeEach(async () => {
    mockLogger = {
      log: jest.fn(),
      error: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: LoggerService, useValue: mockLogger },
        // Mock de otros servicios necesarios
        { provide: 'BotsService', useValue: {} },
        { provide: 'ProfilesService', useValue: {} },
        { provide: 'KnowledgeService', useValue: {} },
        { provide: 'LlmService', useValue: {} },
        { provide: 'ConversationsService', useValue: {} },
        { provide: 'AnalyticsService', useValue: {} },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should process message with basic echo functionality', async () => {
    const request = {
      botId: 'test-bot-id',
      conversationId: 'test-conversation-id',
      message: 'Hello test message',
    };

    const result = await service.processMessage('test-uid', request);

    expect(result).toBeDefined();
    expect(result.response).toBe('Echo: Hello test message');
    expect(result.usedRag).toBe(false);
    expect(result.metrics.tokenUsage.promptTokens).toBe(request.message.length);
  });
});