export interface EmbedRequest {
  id: string;
  vector: number[];
  payload?: Record<string, any>;
}

export interface QueryRequest {
  vector: number[];
  topK?: number;
  filter?: Record<string, any>;
}

export interface VectorstoreProvider {
  upsert(items: EmbedRequest[]): Promise<{ upserted: number }>;
  query(req: QueryRequest): Promise<{ matches: Array<{ id: string; score: number; payload?: any }> }>;
}
