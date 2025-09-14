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

export interface VectorstoreCallOptions {
  collection?: string;
  vectorSize?: number;
}

export interface VectorstoreProvider {
  upsert(items: EmbedRequest[], opts?: VectorstoreCallOptions): Promise<{ upserted: number }>;
  query(req: QueryRequest, opts?: VectorstoreCallOptions): Promise<{ matches: Array<{ id: string; score: number; payload?: any }> }>;
  ensureCollection?(collectionName?: string, vectorSize?: number): Promise<void>;
}
