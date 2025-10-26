import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '../core/utils/logger.service';
import { TokenCounterService } from '../core/utils/token-counter.service';
import { ResilienceService } from '../core/utils/resilience.service';
import { LLM_PROVIDERS } from '../core/constants';
import {
  LlmProviderInterface,
  LlmConfig,
  ChatCompletionRequest,
  ChatCompletionResponse,
  ChatCompletionChunk,
  ChatMessage,
} from './interfaces/llm.interface';
import { OpenAiProvider } from './providers/openai.provider';

/**
 * LLM Service - Servicio de alto nivel para LLM
 * 
 * Responsabilidades:
 * - Orquestar diferentes providers de LLM
 * - Manejar configuración y routing por provider
 * - Soporte para streaming
 * - Conteo de tokens y métricas
 * - Fallbacks y retry logic
 */
@Injectable()
export class LlmService {
  private readonly providers = new Map<string, LlmProviderInterface>();

  constructor(
    private readonly configService: ConfigService,
    private readonly loggerService: LoggerService,
    private readonly tokenCounter: TokenCounterService,
    private readonly resilienceService: ResilienceService,
    private readonly openAiProvider: OpenAiProvider,
  ) {
    // Registrar providers disponibles
    this.registerProvider(this.openAiProvider);
  }

  /**
   * Registrar un provider de LLM
   */
  private registerProvider(provider: LlmProviderInterface): void {
    this.providers.set(provider.provider, provider);
    this.loggerService.log(`LLM provider registered: ${provider.provider}`, 'LlmService');
  }

  /**
   * Obtener provider por nombre
   */
  private getProvider(providerName: string): LlmProviderInterface {
    const provider = this.providers.get(providerName);
    if (!provider) {
      throw new BadRequestException(`LLM provider '${providerName}' not found`);
    }
    return provider;
  }

  /**
   * Completación de chat sin streaming con resiliencia
   */
  async chatCompletion(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    const provider = this.getProvider(request.config.provider);
    
    // Validar configuración
    if (!provider.validateConfig(request.config)) {
      throw new BadRequestException(`Invalid configuration for provider '${request.config.provider}'`);
    }

    // Agregar system prompt si está configurado
    const messages = this.buildMessages(request.messages, request.config.systemPrompt);
    const enhancedRequest = { ...request, messages };

    try {
      const startTime = Date.now();
      
      // Usar resiliencia para la operación LLM
      const response = await this.resilienceService.executeLlmOperation(
        async () => provider.chatCompletion(enhancedRequest),
        {
          serviceName: `llm-${request.config.provider}`,
          retryOn: (error) => this.shouldRetryLlmError(error),
          onRetry: (error, attempt) => {
            this.loggerService.warn(
              `LLM ${request.config.provider} reintento ${attempt}: ${error.message}`,
              'LlmService'
            );
          },
        }
      );

      const duration = Date.now() - startTime;

      // Log métricas
      this.loggerService.timing('LLM chat completion', duration, 'LlmService', {
        provider: request.config.provider,
        model: request.config.model,
        tokens: response.usage.totalTokens,
        cost: this.tokenCounter.estimateCost(response.usage.totalTokens, request.config.model),
      });

      return response;
    } catch (error) {
      this.loggerService.error('LLM chat completion failed', error.stack, 'LlmService', {
        provider: request.config.provider,
        model: request.config.model,
      });
      throw error;
    }
  }

  /**
   * Completación de chat con streaming y resiliencia
   */
  async *chatCompletionStream(request: ChatCompletionRequest): AsyncIterable<ChatCompletionChunk> {
    const provider = this.getProvider(request.config.provider);
    
    // Validar configuración
    if (!provider.validateConfig(request.config)) {
      throw new BadRequestException(`Invalid configuration for provider '${request.config.provider}'`);
    }

    // Agregar system prompt si está configurado
    const messages = this.buildMessages(request.messages, request.config.systemPrompt);
    const enhancedRequest = { ...request, messages };

    try {
      const startTime = Date.now();
      let totalTokens = 0;

      // Para streaming, usamos resiliencia pero sin retry automático en el stream
      const streamGenerator = await this.resilienceService.executeLlmOperation(
        async () => provider.chatCompletionStream(enhancedRequest),
        {
          serviceName: `llm-stream-${request.config.provider}`,
          useCircuitBreaker: true,
          timeoutMs: 60000, // Timeout más largo para streaming
        }
      );

      for await (const chunk of streamGenerator) {
        if (chunk.usage) {
          totalTokens = chunk.usage.totalTokens;
        }
        yield chunk;
      }

      const duration = Date.now() - startTime;
      
      // Log métricas al final del stream
      this.loggerService.timing('LLM streaming completion', duration, 'LlmService', {
        provider: request.config.provider,
        model: request.config.model,
        tokens: totalTokens,
        cost: this.tokenCounter.estimateCost(totalTokens, request.config.model),
      });
    } catch (error) {
      this.loggerService.error('LLM streaming failed', error.stack, 'LlmService', {
        provider: request.config.provider,
        model: request.config.model,
      });
      throw error;
    }
  }

  /**
   * Verificar disponibilidad de un provider
   */
  async isProviderAvailable(providerName: string): Promise<boolean> {
    try {
      const provider = this.getProvider(providerName);
      return await provider.isAvailable();
    } catch {
      return false;
    }
  }

  /**
   * Obtener lista de providers disponibles
   */
  getAvailableProviders(): string[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Validar configuración de LLM
   */
  validateConfig(config: LlmConfig): boolean {
    try {
      const provider = this.getProvider(config.provider);
      return provider.validateConfig(config);
    } catch {
      return false;
    }
  }

  /**
   * Construir mensajes con system prompt
   */
  private buildMessages(messages: ChatMessage[], systemPrompt?: string): ChatMessage[] {
    const result: ChatMessage[] = [];
    
    // Agregar system prompt si está configurado
    if (systemPrompt) {
      result.push({
        role: 'system',
        content: systemPrompt,
      });
    }
    
    // Agregar mensajes del usuario
    result.push(...messages);
    
    return result;
  }

  /**
   * Estimar tokens de un texto
   */
  estimateTokens(text: string, model: string): number {
    return this.tokenCounter.countTokens(text, model);
  }

  /**
   * Estimar costo de una generación
   */
  estimateCost(tokens: number, model: string, type: 'input' | 'output' = 'input'): number {
    return this.tokenCounter.estimateCost(tokens, model, type);
  }

  /**
   * Método simplificado para generar texto (compatibilidad con controller)
   */
  async generate(prompt: string, options?: any) {
    const defaultConfig: LlmConfig = {
      provider: 'openai',
      model: 'gpt-4o-mini',
      temperature: 0.7,
      maxTokens: 1024,
      ...options
    };

    const messages: ChatMessage[] = [
      { role: 'user', content: prompt }
    ];

    const request: ChatCompletionRequest = {
      messages,
      config: defaultConfig
    };

    return this.chatCompletion(request);
  }

  /**
   * Determinar si un error de LLM debe reintentar
   */
  private shouldRetryLlmError(error: any): boolean {
    // Retry en errores de red y timeout
    if (error.code === 'ECONNRESET' || 
        error.code === 'ENOTFOUND' || 
        error.code === 'ECONNREFUSED' ||
        error.code === 'ETIMEDOUT') {
      return true;
    }

    // Retry en rate limits (429) y errores 5xx del servidor
    if (error.response) {
      const status = error.response.status;
      return status === 429 || status === 502 || status === 503 || status === 504;
    }

    // Retry en timeouts
    if (error.message && error.message.toLowerCase().includes('timeout')) {
      return true;
    }

    // No retry en errores de autenticación, cuota, o validación
    if (error.response && [401, 403, 400].includes(error.response.status)) {
      return false;
    }

    return false;
  }
}
