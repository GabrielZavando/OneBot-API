import { Injectable, Logger } from '@nestjs/common';

/**
 * Servicio para conteo de tokens usando diferentes proveedores de LLM
 */
@Injectable()
export class TokenCounterService {
  private readonly logger = new Logger(TokenCounterService.name);

  /**
   * Cuenta tokens aproximadamente para texto usando el encoding GPT
   */
  countTokens(text: string, model = 'gpt-3.5-turbo'): number {
    if (!text) return 0;
    
    // Aproximación básica: ~4 caracteres por token para la mayoría de modelos
    // En producción se podría usar tiktoken u otra librería específica
    const avgCharsPerToken = this.getAvgCharsPerToken(model);
    return Math.ceil(text.length / avgCharsPerToken);
  }

  /**
   * Estima el costo basado en tokens y modelo
   */
  estimateCost(tokens: number, model: string, type: 'input' | 'output' = 'input'): number {
    const pricing = this.getModelPricing(model);
    return (tokens / 1000) * (type === 'input' ? pricing.input : pricing.output);
  }

  private getAvgCharsPerToken(model: string): number {
    const modelMap: Record<string, number> = {
      'gpt-3.5-turbo': 4,
      'gpt-4': 4,
      'gpt-4-turbo': 4,
      'claude-3': 4.5,
      'gemini-pro': 4.2,
      default: 4,
    };
    
    return modelMap[model] || modelMap.default;
  }

  private getModelPricing(model: string): { input: number; output: number } {
    // Precios por 1K tokens en USD (aproximados, actualizar según proveedores)
    const pricingMap: Record<string, { input: number; output: number }> = {
      'gpt-3.5-turbo': { input: 0.0015, output: 0.002 },
      'gpt-4': { input: 0.03, output: 0.06 },
      'gpt-4-turbo': { input: 0.01, output: 0.03 },
      'claude-3-sonnet': { input: 0.003, output: 0.015 },
      'gemini-pro': { input: 0.00025, output: 0.0005 },
      default: { input: 0.001, output: 0.002 },
    };
    
    return pricingMap[model] || pricingMap.default;
  }
}