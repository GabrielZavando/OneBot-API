export enum FileType {
  AVATAR = 'avatar',
  DOCUMENT = 'document',
  KNOWLEDGE_BASE = 'knowledge_base',
}

export enum MimeType {
  IMAGE_JPEG = 'image/jpeg',
  IMAGE_PNG = 'image/png',
  IMAGE_WEBP = 'image/webp',
  IMAGE_GIF = 'image/gif',
  PDF = 'application/pdf',
  DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  DOC = 'application/msword',
  TXT = 'text/plain',
  MD = 'text/markdown',
}

export interface FileMetadata {
  id: string;
  fileName: string;
  originalName: string;
  storagePath: string;
  mimeType: string;
  size: number;
  type: FileType;
  url?: string;
  chatbotId?: string;
  processed?: boolean;
  processedAt?: string;
  chunkCount?: number;
  title?: string;
  description?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}
