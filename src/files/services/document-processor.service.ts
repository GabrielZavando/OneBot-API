import { Injectable } from '@nestjs/common';
import { MimeType } from '../types/file.types';

@Injectable()
export class DocumentProcessor {
  
  /**
   * Extrae texto de diferentes tipos de archivo
   */
  async extractText(buffer: Buffer, mimeType: string): Promise<string> {
    switch (mimeType) {
      case MimeType.TXT:
      case MimeType.MD:
        return buffer.toString('utf-8');
      
      case MimeType.PDF:
        return this.extractFromPDF(buffer);
      
      case MimeType.DOCX:
      case MimeType.DOC:
        return this.extractFromWord(buffer);
      
      default:
        throw new Error(`Tipo de archivo no soportado: ${mimeType}`);
    }
  }

  /**
   * Divide el texto en chunks para procesamiento
   */
  async chunkText(text: string, maxChunkSize: number = 1000, overlap: number = 100): Promise<string[]> {
    const chunks: string[] = [];
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    let currentChunk = '';
    
    for (const sentence of sentences) {
      const potentialChunk = currentChunk + sentence.trim() + '. ';
      
      if (potentialChunk.length > maxChunkSize && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        
        // Overlap: conservar las últimas palabras para el siguiente chunk
        const words = currentChunk.split(' ');
        const overlapWords = words.slice(-Math.floor(overlap / 10));
        currentChunk = overlapWords.join(' ') + ' ' + sentence.trim() + '. ';
      } else {
        currentChunk = potentialChunk;
      }
    }
    
    if (currentChunk.trim().length > 0) {
      chunks.push(currentChunk.trim());
    }
    
    return chunks.filter(chunk => chunk.length > 50); // Filtrar chunks muy pequeños
  }

  /**
   * Extrae texto de PDF (implementación básica)
   */
  private async extractFromPDF(buffer: Buffer): Promise<string> {
    try {
      // Para implementación completa, usar librería como pdf-parse
      // const pdf = await import('pdf-parse');
      // const data = await pdf.default(buffer);
      // return data.text;
      
      // Por ahora, implementación mock
      return `[Contenido PDF - ${buffer.length} bytes]
      Este es un contenido de ejemplo extraído de un PDF.
      En una implementación real, aquí iría el texto extraído del documento.`;
    } catch (error) {
      throw new Error(`Error extrayendo texto de PDF: ${error.message}`);
    }
  }

  /**
   * Extrae texto de documentos Word (implementación básica)
   */
  private async extractFromWord(buffer: Buffer): Promise<string> {
    try {
      // Para implementación completa, usar librería como mammoth
      // const mammoth = await import('mammoth');
      // const result = await mammoth.extractRawText({ buffer });
      // return result.value;
      
      // Por ahora, implementación mock
      return `[Contenido Word - ${buffer.length} bytes]
      Este es un contenido de ejemplo extraído de un documento Word.
      En una implementación real, aquí iría el texto extraído del documento.`;
    } catch (error) {
      throw new Error(`Error extrayendo texto de Word: ${error.message}`);
    }
  }

  /**
   * Valida si el tipo de archivo es soportado para procesamiento
   */
  isSupportedForProcessing(mimeType: string): boolean {
    return [
      MimeType.TXT,
      MimeType.MD,
      MimeType.PDF,
      MimeType.DOCX,
      MimeType.DOC,
    ].includes(mimeType as MimeType);
  }

  /**
   * Valida si el tipo de archivo es una imagen válida para avatar
   */
  isSupportedImage(mimeType: string): boolean {
    return [
      MimeType.IMAGE_JPEG,
      MimeType.IMAGE_PNG,
      MimeType.IMAGE_WEBP,
      MimeType.IMAGE_GIF,
    ].includes(mimeType as MimeType);
  }
}
