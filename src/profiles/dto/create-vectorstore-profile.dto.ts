import { IsString, IsOptional, IsBoolean, IsObject, IsIn } from 'class-validator';
import { VectorstoreProvider } from '../../core/constants';

export class CreateVectorstoreProfileDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsIn(['qdrant', 'pinecone', 'weaviate'])
  provider: VectorstoreProvider;

  @IsObject()
  config: {
    url?: string;
    apiKey?: string;
    collectionName?: string;
    dimensions?: number;
    metric?: 'cosine' | 'euclidean' | 'dot';
    topK?: number;
    scoreThreshold?: number;
    [key: string]: any;
  };

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}