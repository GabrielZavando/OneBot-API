import { Injectable } from '@nestjs/common';
import { firestore as AdminFirestore, auth as AdminAuth } from 'firebase-admin';
import { ConfigService } from '@nestjs/config';
import { ROLES, Role as AppRole } from '../common/constants';

@Injectable()
export class AuthService {
  constructor(
    private readonly config: ConfigService,
    // Asegúrate de tener inyectadas las instancias de Firebase Admin que ya usas
    // o accede vía firebase-admin directamente si es tu patrón actual.
  ) {}

  private toAppRole(value?: any): AppRole | undefined {
    if (!value) return undefined;
    // Aceptar directamente valores del sistema
    if (value === ROLES.Admin || value === ROLES.Editor || value === ROLES.User) return value as AppRole;
    // Mapear strings genéricos a nuestras constantes
    const v = String(value).toLowerCase();
    if (v === 'admin') return ROLES.Admin;
    if (v === 'editor') return ROLES.Editor;
    if (v === 'user') return ROLES.User;
    return undefined;
  }

  private extractRoleFromClaims(claims: any): AppRole | undefined {
    const raw = claims?.role ?? (Array.isArray(claims?.roles) ? claims.roles[0] : undefined);
    return this.toAppRole(raw);
  }

  private async getRoleFromFirestore(
    db: AdminFirestore.Firestore,
    uid: string,
  ): Promise<AppRole | undefined> {
    const ref = db.collection('users').doc(uid);
    const snap = await ref.get();
    if (snap.exists) {
      const data = snap.data() as any;
      const role = this.toAppRole(data?.role);
      if (role) return role;
    }
    return undefined;
  }

  // Añade/ajusta esta firma según tu implementación actual
  async verifyAndSyncUser(token: string, displayName?: string) {
    // 1) Verificar el token y obtener claims
    const decoded = await AdminAuth().verifyIdToken(token, true);
    const uid = decoded.uid;

    // 2) Resolver el rol (claims -> firestore -> default)
    const db = AdminFirestore();
  let role = this.extractRoleFromClaims(decoded) ?? (await this.getRoleFromFirestore(db, uid)) ?? ROLES.User;

    // 3) Sincronizar documento del usuario en Firestore preservando un rol existente si lo hubiera
    const usersRef = db.collection('users').doc(uid);
    const existing = await usersRef.get();
  const existingRole = this.toAppRole(existing.exists ? (existing.data() as any)?.role : undefined);
    const roleToPersist = existingRole ?? role;

    // Ejemplo (ajusta a tus campos reales):
    const authUser = await AdminAuth().getUser(uid);
    const payload = {
      uid,
      email: authUser.email ?? null,
      displayName: displayName ?? authUser.displayName ?? null,
      photoURL: authUser.photoURL ?? null,
      emailVerified: authUser.emailVerified ?? false,
      // cualquier otro campo que ya grabes...
      role: roleToPersist,
      updatedAt: AdminFirestore.FieldValue.serverTimestamp(),
    };

    await usersRef.set(
      {
        // ...existing code...
        ...payload,
        createdAt: existing.exists ? (existing.data() as any)?.createdAt ?? AdminFirestore.FieldValue.serverTimestamp() : AdminFirestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    // 4) Construir la respuesta que ya devolvías + role
    // Si antes devolvías algo como { user, tokenInfo, ... }, aquí agregamos role.
    const response = {
      // ...existing code que ya retornabas...
      uid: payload.uid,
      email: payload.email,
      displayName: payload.displayName,
      photoURL: payload.photoURL,
      emailVerified: payload.emailVerified,
      role: roleToPersist,
      // opcional: claims útiles (sin exponer sensibles)
    };

    return response;
  }

  // Flujo de login: verifica token, sincroniza y retorna el payload solicitado
  async loginWithToken(token: string, displayName?: string) {
    const decoded = await AdminAuth().verifyIdToken(token, true);
    const uid = decoded.uid;

    const db = AdminFirestore();
    const resolvedRole = this.extractRoleFromClaims(decoded) ?? (await this.getRoleFromFirestore(db, uid)) ?? ROLES.User;

    // Sincronizar usuario (preservando role existente si aplica)
    const usersRef = db.collection('users').doc(uid);
    const existing = await usersRef.get();
    const existingRole = this.toAppRole(existing.exists ? (existing.data() as any)?.role : undefined);
    const roleToPersist = existingRole ?? resolvedRole;

    const authUser = await AdminAuth().getUser(uid);
    await usersRef.set(
      {
        uid,
        email: authUser.email ?? null,
        displayName: displayName ?? authUser.displayName ?? null,
        photoURL: authUser.photoURL ?? null,
        emailVerified: authUser.emailVerified ?? false,
        role: roleToPersist,
        updatedAt: AdminFirestore.FieldValue.serverTimestamp(),
        createdAt:
          existing.exists
            ? (existing.data() as any)?.createdAt ?? AdminFirestore.FieldValue.serverTimestamp()
            : AdminFirestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    const loginSeconds = (decoded.auth_time ?? decoded.iat ?? Math.floor(Date.now() / 1000)) as number;
    const loginTimeIso = new Date(loginSeconds * 1000).toISOString();

    return {
      displayName: displayName ?? authUser.displayName ?? null,
      email: authUser.email ?? null,
      idToken: token,
      loginTime: loginTimeIso,
      uid,
      rol: roleToPersist,
    };
  }
}
