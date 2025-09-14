export interface LlmResponse {
  text: string;
  raw?: unknown;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
}

export interface LlmStreamChunk {
  delta: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  done: boolean;
  raw?: unknown;
}

export interface LlmGenerationOptions {
  stream?: boolean;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  model?: string;
  [key: string]: any;
}

export interface LlmProvider {
  generate(prompt: string, options?: LlmGenerationOptions): Promise<LlmResponse>;
  generateStream?(prompt: string, options?: LlmGenerationOptions): AsyncIterable<LlmStreamChunk>;
}
