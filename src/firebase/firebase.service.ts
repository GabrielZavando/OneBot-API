import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';
import { readFileSync } from 'fs';

/**
 * Firebase Service - Centraliza el SDK Admin de Firebase
 * 
 * Responsabilidades:
 * - Inicializar Firebase Admin SDK único
 * - Exponer app, firestore, storage, auth
 * - Helpers para batch operations y transacciones
 * - Evitar inicializaciones duplicadas
 */
@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private app: admin.app.App;
  private firestore: admin.firestore.Firestore;
  private storage: admin.storage.Storage;
  private auth: admin.auth.Auth;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    this.initializeFirebase();
  }

  private initializeFirebase() {
    if (admin.apps.length > 0) {
      this.logger.log('Firebase already initialized');
      this.setServices();
      return;
    }

    try {
      // Intentar usar archivo de credenciales local
      const serviceAccount = JSON.parse(
        readFileSync('./firebase-sdk.json', 'utf8')
      );

      this.app = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: serviceAccount.project_id,
        storageBucket: `${serviceAccount.project_id}.firebasestorage.app`,
      });

      this.logger.log('Firebase initialized with firebase-sdk.json');
    } catch (error) {
      this.logger.warn('Failed to load firebase-sdk.json, trying environment variables');
      
      try {
        // Usar variables de entorno
        const projectId = this.configService.get('FIREBASE_PROJECT_ID');
        const clientEmail = this.configService.get('FIREBASE_CLIENT_EMAIL');
        const privateKey = this.configService.get('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n');

        if (projectId && clientEmail && privateKey) {
          this.app = admin.initializeApp({
            credential: admin.credential.cert({
              projectId,
              clientEmail,
              privateKey,
            }),
            projectId,
            storageBucket: `${projectId}.firebasestorage.app`,
          });

          this.logger.log('Firebase initialized with environment variables');
        } else {
          throw new Error('Missing Firebase configuration');
        }
      } catch (envError) {
        this.logger.error('Failed to initialize Firebase', envError.stack);
        throw envError;
      }
    }

    this.setServices();
    this.configureFirestore();
  }

  private setServices() {
    this.app = admin.app();
    this.firestore = admin.firestore();
    this.storage = admin.storage();
    this.auth = admin.auth();
  }

  private configureFirestore() {
    try {
      this.firestore.settings({ ignoreUndefinedProperties: true });
      this.logger.log('Firestore configured with ignoreUndefinedProperties');
    } catch (error) {
      // Ignorar error si ya está configurado
      this.logger.debug('Firestore settings already configured');
    }
  }

  // Getters principales
  getApp(): admin.app.App {
    return this.app;
  }

  getFirestore(): admin.firestore.Firestore {
    return this.firestore;
  }

  getStorage(): admin.storage.Storage {
    return this.storage;
  }

  getAuth(): admin.auth.Auth {
    return this.auth;
  }

  // Helpers de autenticación
  async verifyIdToken(idToken: string): Promise<admin.auth.DecodedIdToken> {
    try {
      return await this.auth.verifyIdToken(idToken);
    } catch (error) {
      this.logger.error('Error verifying ID token', error.stack);
      throw error;
    }
  }

  // Helpers para operaciones en lote
  createBatch(): admin.firestore.WriteBatch {
    return this.firestore.batch();
  }

  async runTransaction<T>(
    updateFunction: (transaction: admin.firestore.Transaction) => Promise<T>
  ): Promise<T> {
    return this.firestore.runTransaction(updateFunction);
  }

  // Helper para referencias de colección
  collection(path: string): admin.firestore.CollectionReference {
    return this.firestore.collection(path);
  }

  // Helper para referencias de documento
  doc(path: string): admin.firestore.DocumentReference {
    return this.firestore.doc(path);
  }

  // Helper para timestamps
  timestamp(): admin.firestore.Timestamp {
    return admin.firestore.Timestamp.now();
  }

  // Helper para FieldValue
  get FieldValue() {
    return admin.firestore.FieldValue;
  }
}


