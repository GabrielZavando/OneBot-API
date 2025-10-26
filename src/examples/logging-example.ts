import { LoggerService } from '../core/utils/logger.service';
import { PiiRedactionService } from '../core/utils/pii-redaction.service';
import { ConfigService } from '@nestjs/config';

/**
 * Ejemplo de uso del sistema de logging estructurado
 * 
 * Este archivo demuestra cómo usar todas las características del nuevo sistema:
 * - Logging estructurado con contexto
 * - Redacción automática de PII
 * - Métricas de performance
 * - Trazabilidad con requestId
 * - Logs específicos por tipo de operación
 */

// Configuración de ejemplo
const configService = new ConfigService();
const piiRedactionService = new PiiRedactionService(configService);
const logger = new LoggerService(configService, piiRedactionService);

// Ejemplo 1: Log estructurado básico
logger.structured({
  type: 'chat_operation',
  level: 'info',
  message: 'Procesando mensaje del usuario',
  timestamp: new Date().toISOString(),
  requestId: 'req-12345678',
  botId: 'bot-example',
  conversationId: 'conv-abcd1234',
  data: {
    userMessage: 'Hola, necesito ayuda',
    messageLength: 23,
  }
});

// Ejemplo 2: Métricas de performance
logger.performance('chat_processing', {
  totalTime: 1250,
  botRetrievalTime: 50,
  ragDecisionTime: 25,
  ragExecutionTime: 400,
  llmTime: 650,
  persistenceTime: 100,
  analyticsTime: 25,
}, {
  requestId: 'req-12345678',
  botId: 'bot-example',
  conversationId: 'conv-abcd1234',
});

// Ejemplo 3: Decisión RAG
logger.ragDecision({
  usedRag: true,
  ragDecisionReason: 'Mensaje largo, bot con vectorstore, política auto',
  ragGates: {
    minChars: true,
    smallTalk: false,
    minScore: true,
    thresholdCount: true,
  },
  documentsRetrieved: 3,
  averageScore: 0.85,
  maxScore: 0.92,
  documentsAboveThreshold: 2,
}, {
  requestId: 'req-12345678',
  botId: 'bot-example',
});

// Ejemplo 4: Operación LLM
logger.llmOperation('response', {
  provider: 'openai',
  model: 'gpt-4',
  promptTokens: 450,
  completionTokens: 200,
  totalTokens: 650,
  estimatedCost: 0.0195,
  responseTime: 650,
}, {
  requestId: 'req-12345678',
  botId: 'bot-example',
  conversationId: 'conv-abcd1234',
});

// Ejemplo 5: Error estructurado
const error = new Error('Error de conexión con la base de datos');
logger.structuredError(error, {
  requestId: 'req-12345678',
  botId: 'bot-example',
  conversationId: 'conv-abcd1234',
}, {
  operation: 'database_query',
  query: 'SELECT * FROM conversations WHERE id = ?',
  retryAttempt: 2,
});

// Ejemplo 6: Redacción automática de PII
logger.structured({
  type: 'analytics',
  level: 'info',
  message: 'Evento de usuario registrado',
  timestamp: new Date().toISOString(),
  requestId: 'req-87654321',
  data: {
    userEmail: 'usuario@ejemplo.com', // Se redactará automáticamente
    phoneNumber: '+34 612 345 678',   // Se redactará automáticamente
    ipAddress: '192.168.1.100',       // Se redactará automáticamente
    messageContent: 'Mi número es 612345678 y mi email es test@gmail.com', // Se redactará
    creditCard: '4532-1234-5678-9012', // Se redactará automáticamente
  }
});

console.log('✅ Ejemplos de logging estructurado ejecutados');
console.log('📊 Características implementadas:');
console.log('  - Logging estructurado con contexto completo');
console.log('  - Redacción automática de PII (emails, teléfonos, IPs, tarjetas)');
console.log('  - Métricas de performance con breakdown detallado');
console.log('  - Trazabilidad con requestId único por operación');
console.log('  - Logs específicos para RAG, LLM, Chat y HTTP');
console.log('  - Interceptor global para captura automática de requests');
console.log('  - Backward compatibility con métodos legacy');