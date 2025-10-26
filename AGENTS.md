# 🤖 OneBot-API — Guía de Contexto para Desarrolladores y GitHub Copilot

> **Guía optimizada para uso en Visual Studio Code con GitHub Copilot**\
> Versión: 2.0 (2025-10-15)

---

## 🧭 Propósito y Uso

Este archivo proporciona **contexto operativo para GitHub Copilot** y otros asistentes de IA integrados en Visual Studio Code.\
Permite que las sugerencias de Copilot se alineen con la **arquitectura, convenciones y reglas del proyecto OneBot-API**, basado en **NestJS 11**.

### Cómo se usa

- GitHub Copilot leerá este archivo como **fuente de contexto** al generar código o sugerencias.
- Los comandos aquí definidos ayudan a Copilot y al equipo a mantener un flujo de trabajo coherente.
- Este documento **no reemplaza** el `README.md`; lo complementa con prácticas técnicas específicas para este entorno.

---

## ⚙️ Comandos de Configuración y Ejecución

Comandos esenciales que Copilot y los desarrolladores deben usar:

```bash
# Instalar dependencias
npm ci

# Iniciar entorno local de desarrollo
npm run start:dev

# Construir el proyecto
npm run build

# Ejecutar pruebas unitarias
npm run test

# Revisar lint y formato
npm run lint
npm run format
```

**Variables de entorno requeridas:**

```bash
GOOGLE_APPLICATION_CREDENTIALS="/ruta/a/service-account.json"
OPENAI_API_KEY="sk-..."
WIDGET_JWT_SECRET="clave-super-secreta"
```

Copilot debe evitar sugerir valores reales para estas variables.

---

## 🧪 Pruebas y Validación

Antes de cada commit o PR:

1. Ejecutar `npm run lint` y corregir errores.
2. Asegurar que `npm test` pase todas las pruebas.
3. Verificar `npm run build` sin warnings críticos.
4. Validar que los endpoints `/api/v1/bots`, `/api/v1/chat` y `/api/v1/knowledge` respondan correctamente.

**Copilot:** priorizar sugerencias que mantengan o mejoren la cobertura.

---

## 🧩 Arquitectura del Proyecto

Estructura modular de **NestJS 11**:

- **CoreModule:** servicios globales (`LoggerService`, `ResilienceService`, `TransactionService`).
- **AuthModule:** autenticación (Firebase, JWT, API Keys).
- **BotsModule:** CRUD de bots y ownership.
- **ProfilesModule:** perfiles LLM y gestión de contexto.
- **KnowledgeModule:** RAG (Retrieval Augmented Generation).
- **LlmModule:** proveedores (OpenAI, Gemini, Anthropic).
- **ChatModule:** orquestación de conversación.
- **AnalyticsModule:** métricas, costos y reportes.

**Copilot:** debe sugerir estructuras coherentes con estos módulos y reutilizar sus patrones.

---

## 🛡️ Seguridad

- Nunca incluir secretos ni claves reales en código fuente.
- Variables seguras gestionadas por el entorno CI/CD.
- Todos los endpoints deben tener `AuthGuard` o `EnhancedAuthGuard`.
- Decoradores `@Auth()` y `@Auth({ roles: [...] })` son obligatorios para controladores restringidos.

---

## 🧱 Convenciones y Estilo

- **TypeScript:** `strict: true`; evitar `any`.
- **NestJS:** inyección por constructor; DTOs validados con `class-validator`.
- **Logs:** usar `LoggerService` (estructura JSON).
- **Errores:** usar `HttpException` o derivadas (`NotFoundException`, `ForbiddenException`).
- **Tests:** usar Jest y Supertest.

**Formato de commits:**

```
feat(module): descripción breve
fix(auth): manejo de tokens inválidos
```

Tipos aceptados: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`.

Copilot puede sugerir mensajes de commit respetando este formato.

---

## 🔁 CI/CD (GitHub Actions)

Pipeline automatizado recomendado:

```yaml
steps:
  - uses: actions/checkout@v4
  - run: npm ci
  - run: npm run lint
  - run: npm test
  - run: npm run build
  - run: npm run deploy  # Firebase / Cloud Run
```

**Artifact final:** `/dist`

Copilot debe priorizar sugerencias compatibles con este flujo.

---

## 🧠 Guía para Copilot y Asistentes de IA

1. Mantener consistencia con los patrones de NestJS.
2. No modificar contratos públicos ni interfaces exportadas.
3. Usar validación estricta (`class-validator`).
4. No agregar dependencias sin aprobación.
5. Todo nuevo endpoint debe tener autenticación.
6. Si se integra un nuevo proveedor LLM, documentarlo.
7. Conservar logs y ampliar contexto cuando sea útil.
8. Asegurar atomicidad con `TransactionService`.
9. Crear tests para cada nuevo servicio.
10. Actualizar esta guía si se modifica el flujo de autenticación.

---

## 🧰 Comandos Frecuentes

```bash
# Despliegue en producción
npm run build && npm run start:prod

# Testing con cobertura completa
npm run test:cov

# Validación de estilo
npm run lint && npm run format
```

---

## 🧾 Changelog

- **2025-10-15:** Versión adaptada a Visual Studio Code + GitHub Copilot.
  - Eliminadas referencias a Aider, Gemini, CrewAI.
  - Añadidas instrucciones específicas para Copilot.
  - Mejorado formato para lectura contextual.
  - Mantiene cumplimiento con estándar agents.md.

---

**Mantenedor:** Gabriel Zavando\
**Repositorio:** [https://github.com/GabrielZavando/OneBot-API](https://github.com/GabrielZavando/OneBot-API)\
**Versión actual:** 2.0

