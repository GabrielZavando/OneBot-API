import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { VectorstoreService } from '../vectorstore/vectorstore.service';
import { DocumentProcessor } from './services/document-processor.service';
import { FileType, FileMetadata } from './types/file.types';
import { UploadDocumentDto, FileResponseDto } from './dto/file.dto';
import { Response } from 'express';

@Injectable()
export class FilesService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly vectorstore: VectorstoreService,
    private readonly documentProcessor: DocumentProcessor,
  ) {}

  private collection() {
    return this.firebase.getFirestore().collection('files');
  }

  private storage() {
    return this.firebase.getStorage().bucket();
  }

  /**
   * Sube un avatar para chatbot
   */
  async uploadAvatar(file: Express.Multer.File): Promise<FileResponseDto> {
    if (!this.documentProcessor.isSupportedImage(file.mimetype)) {
      throw new BadRequestException('Tipo de imagen no soportado. Use JPG, PNG, WebP o GIF.');
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB max
      throw new BadRequestException('El archivo es demasiado grande. Máximo 5MB.');
    }

    // Generar nombre único usando timestamp
    const timestamp = Date.now();
    const extension = file.originalname.split('.').pop();
    const fileName = `avatars/${timestamp}.${extension}`;

    // Subir a Firebase Storage
    const bucket = this.storage();
    const fileRef = bucket.file(fileName);
    
    await fileRef.save(file.buffer, {
      metadata: {
        contentType: file.mimetype,
        cacheControl: 'public, max-age=31536000', // Cache 1 año
      }
    });

    // Hacer público para lectura
    await fileRef.makePublic();
    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`;

    // Guardar metadata en Firestore (Firebase genera el ID)
    const docRef = await this.collection().add({
      fileName: `avatar_${timestamp}.${extension}`,
      originalName: file.originalname,
      storagePath: fileName,
      mimeType: file.mimetype,
      size: file.size,
      type: FileType.AVATAR,
      url: publicUrl,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return {
      id: docRef.id, // ID generado por Firebase
      fileName: file.originalname,
      url: publicUrl,
      size: file.size,
      mimeType: file.mimetype,
    };
  }

  /**
   * Sube un documento para procesamiento RAG
   */
  async uploadDocument(
    chatbotId: string, 
    file: Express.Multer.File, 
    metadata: UploadDocumentDto
  ): Promise<FileResponseDto> {
    if (!this.documentProcessor.isSupportedForProcessing(file.mimetype)) {
      throw new BadRequestException('Tipo de documento no soportado. Use PDF, DOCX, DOC, TXT o MD.');
    }

    if (file.size > 50 * 1024 * 1024) { // 50MB max
      throw new BadRequestException('El archivo es demasiado grande. Máximo 50MB.');
    }

    // Verificar que el chatbot existe
    const chatbotDoc = await this.firebase.getFirestore().collection('chatbots').doc(chatbotId).get();
    if (!chatbotDoc.exists) {
      throw new NotFoundException('Chatbot no encontrado');
    }

    // Generar nombre único
    const timestamp = Date.now();
    const extension = file.originalname.split('.').pop();
    const fileName = `documents/${chatbotId}/${timestamp}.${extension}`;

    // Subir a Firebase Storage
    const bucket = this.storage();
    const fileRef = bucket.file(fileName);
    
    await fileRef.save(file.buffer, {
      metadata: {
        contentType: file.mimetype,
      }
    });

    // Guardar metadata en Firestore
    const docRef = await this.collection().add({
      fileName: `${metadata.title}.${extension}`,
      originalName: file.originalname,
      storagePath: fileName,
      mimeType: file.mimetype,
      size: file.size,
      type: FileType.DOCUMENT,
      chatbotId,
      processed: false,
      title: metadata.title,
      description: metadata.description,
      tags: metadata.tags || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const result: FileResponseDto = {
      id: docRef.id,
      fileName: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
      processed: false,
    };

    // Procesar para RAG si se solicita
    if (metadata.processForRAG) {
      // Procesar en background (no bloquear respuesta)
      this.processDocumentForRAG(docRef.id).catch(error => {
        console.error(`Error procesando documento ${docRef.id}:`, error);
      });
    }

    return result;
  }

  /**
   * Procesa un documento para RAG (extracción + embeddings + vectorstore)
   */
  async processDocumentForRAG(documentId: string): Promise<{ documentId: string; chunksProcessed: number }> {
    const doc = await this.collection().doc(documentId).get();
    if (!doc.exists) {
      throw new NotFoundException('Documento no encontrado');
    }

    const fileData = doc.data() as FileMetadata;
    
    if (fileData.processed) {
      throw new BadRequestException('El documento ya ha sido procesado');
    }

    try {
      // 1. Descargar archivo de Storage
      const bucket = this.storage();
      const file = bucket.file(fileData.storagePath);
      const [buffer] = await file.download();

      // 2. Extraer texto
      const text = await this.documentProcessor.extractText(buffer, fileData.mimeType);
      
      if (text.length < 100) {
        throw new BadRequestException('El documento contiene muy poco texto para procesar');
      }

      // 3. Dividir en chunks
      const chunks = await this.documentProcessor.chunkText(text);

      // 4. Verificar configuración vectorstore del chatbot
      if (!fileData.chatbotId) {
        throw new BadRequestException('Documento sin chatbot asociado');
      }
      
      const chatbotDoc = await this.firebase.getFirestore().collection('chatbots').doc(fileData.chatbotId).get();
      const chatbotData = chatbotDoc.data();

      if (chatbotData?.vectorstore?.enabled) {
        // 5. Preparar datos para vectorstore (por ahora sin embeddings reales)
        const vectorstoreItems = chunks.map((chunk: string, index: number) => ({
          id: `${documentId}_chunk_${index}`,
          vector: new Array(384).fill(0), // Vector dummy de 384 dimensiones
          payload: {
            documentId,
            fileName: fileData.fileName,
            title: fileData.title,
            chunkIndex: index,
            text: chunk,
            chatbotId: fileData.chatbotId,
            tags: fileData.tags,
            createdAt: new Date().toISOString(),
          }
        }));

        // 6. Subir a vectorstore
        await this.vectorstore.upsert({
          items: vectorstoreItems,
        });
      }

      // 7. Marcar como procesado
      await this.collection().doc(documentId).update({
        processed: true,
        processedAt: new Date().toISOString(),
        chunkCount: chunks.length,
        textLength: text.length,
        updatedAt: new Date().toISOString(),
      });

      return { documentId, chunksProcessed: chunks.length };
    } catch (error) {
      // Marcar como error de procesamiento
      await this.collection().doc(documentId).update({
        processed: false,
        processingError: error.message,
        updatedAt: new Date().toISOString(),
      });
      throw error;
    }
  }

  /**
   * Obtiene metadata de un archivo
   */
  async getFileMetadata(fileId: string): Promise<FileMetadata> {
    const doc = await this.collection().doc(fileId).get();
    if (!doc.exists) {
      throw new NotFoundException('Archivo no encontrado');
    }
    return { id: doc.id, ...doc.data() } as FileMetadata;
  }

  /**
   * Stream de un archivo para descarga
   */
  async streamFile(fileId: string, res: Response): Promise<void> {
    const fileMetadata = await this.getFileMetadata(fileId);
    
    const bucket = this.storage();
    const file = bucket.file(fileMetadata.storagePath);
    
    // Verificar que el archivo existe en Storage
    const [exists] = await file.exists();
    if (!exists) {
      throw new NotFoundException('Archivo no encontrado en Storage');
    }

    res.setHeader('Content-Type', fileMetadata.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${fileMetadata.originalName}"`);
    
    file.createReadStream().pipe(res);
  }

  /**
   * Lista archivos por chatbot
   */
  async listFilesByChatbot(chatbotId: string, type?: FileType): Promise<FileMetadata[]> {
    let query = this.collection().where('chatbotId', '==', chatbotId);
    
    if (type) {
      query = query.where('type', '==', type);
    }
    
    const snapshot = await query.orderBy('createdAt', 'desc').get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FileMetadata));
  }

  /**
   * Elimina un archivo (metadata + storage)
   */
  async deleteFile(fileId: string): Promise<void> {
    const fileMetadata = await this.getFileMetadata(fileId);
    
    // Eliminar de Storage
    const bucket = this.storage();
    const file = bucket.file(fileMetadata.storagePath);
    const [exists] = await file.exists();
    if (exists) {
      await file.delete();
    }

    // Si era un documento procesado, eliminar del vectorstore
    if (fileMetadata.type === FileType.DOCUMENT && fileMetadata.processed && fileMetadata.chunkCount && fileMetadata.chunkCount > 0) {
      try {
        const chunkIds = Array.from({ length: fileMetadata.chunkCount }, (_, i) => `${fileId}_chunk_${i}`);
        // TODO: Implementar delete en vectorstore service
        console.log(`Eliminar chunks del vectorstore: ${chunkIds.join(', ')}`);
      } catch (error) {
        console.warn(`Error eliminando chunks del vectorstore: ${error.message}`);
      }
    }

    // Eliminar metadata de Firestore
    await this.collection().doc(fileId).delete();
  }
}
