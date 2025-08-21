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
        });

        console.log('Firebase initialized with firebase-sdk.json');
      } catch (error) {
        // Fallback: usar variable de entorno
        const credPath = this.configService.get<string>('GOOGLE_APPLICATION_CREDENTIALS');
        if (credPath) {
          admin.initializeApp({
            credential: admin.credential.cert(credPath),
          });
          console.log('Firebase initialized with credentials path');
        } else {
          // Última opción: credenciales por defecto
          admin.initializeApp();
          console.log('Firebase initialized with default credentials');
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

  async verifyIdToken(idToken: string) {
    return admin.auth().verifyIdToken(idToken);
  }
}


