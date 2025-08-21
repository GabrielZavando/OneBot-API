// Constantes y tipos compartidos para autenticación/autorización

export const AUTH_CONFIG_KEY = 'auth:config';
// Nota: roles y ownership se pasan dentro de AuthConfig asociado a AUTH_CONFIG_KEY

export const ROLES = {
  User: 'user_rol',
  Editor: 'edit_rol',
  Admin: 'admin_rol',
} as const;

export type Role = typeof ROLES[keyof typeof ROLES];

export interface AuthConfig {
  roles?: Role[];
  // Nombre del parámetro en la ruta que debe coincidir con el uid del usuario
  ownership?: string;
}
