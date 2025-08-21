export interface LlmResponse {
  text: string;
  raw?: unknown;
}

export interface LlmProvider {
  generate(prompt: string, options?: Record<string, any>): Promise<LlmResponse>;
}
