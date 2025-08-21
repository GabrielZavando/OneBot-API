import { Injectable, NotFoundException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { Role } from '../common/constants';

@Injectable()
export class AdminService {
    constructor(private readonly firebase: FirebaseService) { }

    // Actualiza roles en el documento de usuario y en los custom claims de Firebase Auth.
    async setUserRoles(uid: string, roles: Role[]) {
        const db = this.firebase.getFirestore();
        const ref = db.collection('users').doc(uid);

        const snap = await ref.get();
        if (!snap.exists) {
            throw new NotFoundException(`Usuario ${uid} no existe`);
        }

        const unique = Array.from(new Set(roles));
        await ref.set({ roles: unique }, { merge: true });

        await this.firebase.getAuth().setCustomUserClaims(uid, { roles: unique });

        return { uid, roles: unique };
    }

    async addUserRole(uid: string, role: Role) {
        const db = this.firebase.getFirestore();
        const ref = db.collection('users').doc(uid);

        const snap = await ref.get();
        if (!snap.exists) {
            throw new NotFoundException(`Usuario ${uid} no existe`);
        }
        const data = snap.data() || {};
        const current: Role[] = Array.isArray(data.roles) ? data.roles : [];
        if (!current.includes(role)) current.push(role);

        await ref.set({ roles: current }, { merge: true });
        await this.firebase.getAuth().setCustomUserClaims(uid, { roles: current });

        return { uid, roles: current };
    }

    async removeUserRole(uid: string, role: Role) {
        const db = this.firebase.getFirestore();
        const ref = db.collection('users').doc(uid);

        const snap = await ref.get();
        if (!snap.exists) {
            throw new NotFoundException(`Usuario ${uid} no existe`);
        }
        const data = snap.data() || {};
        const current: Role[] = Array.isArray(data.roles) ? data.roles : [];
        const next = current.filter((r) => r !== role);

        await ref.set({ roles: next }, { merge: true });
        await this.firebase.getAuth().setCustomUserClaims(uid, { roles: next });

        return { uid, roles: next };
    }

    // Reaplica los roles del documento de usuario a los custom claims
    async syncUserClaims(uid: string) {
        const db = this.firebase.getFirestore();
        const snap = await db.collection('users').doc(uid).get();
        if (!snap.exists) throw new NotFoundException(`Usuario ${uid} no existe`);
        const { roles = [] } = snap.data() || {};
        await this.firebase.getAuth().setCustomUserClaims(uid, { roles });
        return { uid, roles, synced: true };
    }

    // Métricas simples (conteo de colecciones)
    async metrics() {
        const db = this.firebase.getFirestore();

        const usersSnap = await db.collection('users').get();
        const conversationsSnap = await db.collection('conversations').get();
        // messages es una subcolección: usamos collectionGroup
        const messagesSnap = await db.collectionGroup('messages').get();

        return {
            usersCount: usersSnap.size,
            conversationsCount: conversationsSnap.size,
            messagesCount: messagesSnap.size,
        };
    }
}