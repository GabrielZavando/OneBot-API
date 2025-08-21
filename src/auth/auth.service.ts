import { Injectable } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import * as admin from 'firebase-admin';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { User } from '../users/interfaces/user.interface';

@Injectable()
export class AuthService {
  constructor(private readonly firebase: FirebaseService) {}

  async registerWithEmail(email: string, password: string, displayName?: string): Promise<admin.auth.UserRecord> {
    const auth = this.firebase.getAuth();
    const userRecord = await auth.createUser({ email, password, displayName });

    const db = this.firebase.getFirestore();
    const defaultRoles: ('user_rol' | 'edit_rol' | 'admin_rol')[] = ['user_rol'];

    const dto: CreateUserDto = {
      uid: userRecord.uid,
      email: userRecord.email ?? '',
      displayName: userRecord.displayName ?? null,
      photoURL: userRecord.photoURL ?? 'https://default.photo.url',
      provider: 'password',
      roles: defaultRoles, // Asignar rol por defecto
    };

    await db.collection('users').doc(userRecord.uid).set({
      ...dto,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return userRecord;
  }

  async verifyToken(idToken: string) {
    return this.firebase.verifyIdToken(idToken);
  }

  async getUserByUid(uid: string) {
    const db = this.firebase.getFirestore();
    const doc = await db.collection('users').doc(uid).get();
    return doc.exists ? doc.data() : null;
  }

  async verifyAndSyncUser(token: string, displayName?: string) {
    const decodedToken = await this.firebase.verifyIdToken(token);

    const db = this.firebase.getFirestore();
    const userRef = db.collection('users').doc(decodedToken.uid);
    const userDoc = await userRef.get();

    const defaultRoles: ('user_rol' | 'edit_rol' | 'admin_rol')[] = ['user_rol'];

    if (!userDoc.exists) {
      // Crear usuario si no existe
      const newUser = {
        uid: decodedToken.uid,
        email: decodedToken.email ?? '',
        displayName: displayName ?? decodedToken.name ?? '',
        photoURL: decodedToken.picture ?? 'https://default.photo.url',
        provider: decodedToken.firebase.sign_in_provider ?? 'password',
        roles: defaultRoles,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      };
      await userRef.set(newUser);
      return newUser;
    } else {
      // Si el usuario existe pero queremos actualizar el displayName
      if (displayName && displayName !== userDoc.data()?.displayName) {
        await userRef.update({
          displayName: displayName,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        // Retornar usuario actualizado
        const updatedDoc = await userRef.get();
        return updatedDoc.data();
      }
      // Retornar usuario existente
      return userDoc.data();
    }
  }
}
