import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';
import { readFileSync } from 'fs';

@Injectable()
export class FirebaseService implements OnModuleInit {
  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    if (!admin.apps.length) {
      try {
        // Primero intentar usar el archivo de credenciales usando firebase-sdk.json
        const serviceAccount = JSON.parse(
          readFileSync('./firebase-sdk.json', 'utf8')
        );

        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          projectId: serviceAccount.project_id,
          storageBucket: `${serviceAccount.project_id}.firebasestorage.app`,
        });

        console.log('Firebase initialized with firebase-sdk.json');
        // Configurar Firestore para ignorar propiedades undefined
        try {
          admin.firestore().settings({ ignoreUndefinedProperties: true });
        } catch (e) {
          // En algunas versiones esto puede lanzar si se llama múltiples veces; ignorar
        }
      } catch (error) {
        // Fallback: usar variable de entorno
        const credPath = this.configService.get<string>('GOOGLE_APPLICATION_CREDENTIALS');
        if (credPath) {
          admin.initializeApp({
            credential: admin.credential.cert(credPath),
          });
          console.log('Firebase initialized with credentials path');
          try {
            admin.firestore().settings({ ignoreUndefinedProperties: true });
          } catch (e) {}
        } else {
          // Última opción: credenciales por defecto
          admin.initializeApp();
          console.log('Firebase initialized with default credentials');
          try {
            admin.firestore().settings({ ignoreUndefinedProperties: true });
          } catch (e) {}
        }
      }
    }
  }

  getAuth() {
    return admin.auth();
  }

  getFirestore() {
    return admin.firestore();
  }

  getStorage() {
    return admin.storage();
  }

  async verifyIdToken(idToken: string) {
    return admin.auth().verifyIdToken(idToken);
  }
}


