# IO Card Issuer & Processor

Sistema de emisión y procesamiento de tarjetas de crédito con NestJS, Kafka y Prisma.

## 🚀 Instalación

### Requisitos previos
- Node.js >= 18
- Docker & Docker Compose
- npm o yarn

### 1. Clonar y configurar

```bash
cd Globant/io

# Instalar dependencias en ambos módulos
cd card-issuer && npm install && cd ..
cd card-processor && npm install && cd ..
```

### 2. Iniciar servicios con Docker

```bash
# Inicia PostgreSQL y Kafka
docker-compose up --build -d
```

### 3. Configurar base de datos

```bash
# En card-issuer
cd card-issuer
npx prisma generate
npx prisma db push
cd ..

# En card-processor
cd card-processor
npx prisma generate
npx prisma db push
cd ..
```

---

## Despliegue en Local

### Terminal 1 - Card Issuer (Puerto 3000)

```bash
cd card-issuer
npm run dev
```

Salida esperada:
```
[Nest] - 04/09/2026 9:00:00 AM     LOG [NestFactory] Starting Nest application...
[Nest] - 04/09/2026 9:00:01 AM     LOG [InstanceLoader] AppModule dependencies initialized...
[Nest] - 04/09/2026 9:00:01 AM     LOG [NestApplication] Nest application successfully started
Server running on http://localhost:3000
```

### Terminal 2 - Card Processor (Consumidor Kafka)

```bash
cd card-processor
npm run dev
```

Salida esperada:
```
[Nest] - 04/09/2026 9:00:02 AM     LOG [NestFactory] Starting Nest application...
[Nest] - 04/09/2026 9:00:03 AM     LOG [KafkaConsumerService] Starting Kafka consumer...
```

---

## Tests

### Ejecutar tests de card-issuer
```bash
cd card-issuer
npm test
```

Resultado esperado:
```
Test Suites: 3 passed, 3 total
Tests:       15 passed, 15 total
```

### Ejecutar tests de card-processor
```bash
cd card-processor
npm test
```

Resultado esperado:
```
Test Suites: 2 passed, 2 total
Tests:       10 passed, 10 total
```

---

## URLs y Endpoints

### Card Issuer (REST API)

**Base URL:** `http://localhost:3000`

#### 1. Solicitar una tarjeta
```bash
POST http://localhost:3000/cards/issue
Content-Type: application/json

{
  "documentType": "DNI",
  "documentNumber": "12345678",
  "email": "usuario@example.com",
  "age": 30,
  "cardType": "VISA",
  "currency": "PEN",
  "forceError": false
}
```

**Respuesta exitosa (202 Accepted):**
```json
{
  "requestId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "PENDING"
}
```

#### 2. Health Check / Monitoreo
```bash
GET http://localhost:3000/monitoring/health
```

**Respuesta:**
```json
{
  "status": "ok",
  "uptime": 123.45
}
```

### Metrics

**Base URL:** `http://localhost:8080`

#### Métricas de Card Issuer
```bash
GET http://localhost:8080/metrics
```

**Métricas disponibles:**
- `card_requests_total` - Total de solicitudes (etiquetas: status)
- `card_processing_duration_seconds` - Duración del procesamiento

