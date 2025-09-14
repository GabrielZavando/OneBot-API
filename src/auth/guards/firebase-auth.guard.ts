import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { FirebaseService } from '../../firebase/firebase.service';
import { ROLES, Role } from '../../common/constants';

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  constructor(private readonly firebase: FirebaseService) {}

  private toAppRole(value?: any): Role | undefined {
    if (!value) return undefined;
    // Aceptar directamente valores del sistema
    if (value === ROLES.Admin || value === ROLES.Editor || value === ROLES.User) return value as Role;
    // Mapear strings genéricos a nuestras constantes
    const v = String(value).toLowerCase();
    if (v === 'admin') return ROLES.Admin;
    if (v === 'editor') return ROLES.Editor;
    if (v === 'user') return ROLES.User;
    return undefined;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const authHeader = req.headers?.authorization || '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Missing or invalid Authorization header');
    }

    try {
      const decoded = await this.firebase.verifyIdToken(token);
      
      // Obtener rol desde Firestore como fuente de verdad
      let userRole: Role = ROLES.User; // default
      try {
        const db = this.firebase.getFirestore();
        const userDoc = await db.collection('users').doc(decoded.uid).get();
        if (userDoc.exists) {
          const userData = userDoc.data();
          const firestoreRole = this.toAppRole(userData?.role);
          if (firestoreRole) {
            userRole = firestoreRole;
          }
        }
      } catch (error) {
        // Si falla la consulta a Firestore, usar role de claims o default
        const claimRole = this.toAppRole(decoded.role || (decoded.roles && decoded.roles[0]));
        if (claimRole) {
          userRole = claimRole;
        }
      }

      req.user = {
        uid: decoded.uid,
        email: decoded.email ?? null,
        role: userRole, // Un solo rol
      };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid Firebase token');
    }
  }
}
