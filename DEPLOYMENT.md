# Déploiement Nano Banana Studio

## Options de Déploiement

### 1. Docker Compose (Recommandé)

#### Prérequis
- Docker 20+
- Docker Compose 2+
- Clé API Google Gemini

#### Configuration

Créer `.env` à la racine:
```env
GOOGLE_API_KEY=your_gemini_api_key_here
```

#### Démarrage

```bash
# Build et démarrage
docker-compose up -d

# Vérifier les logs
docker-compose logs -f

# Arrêter
docker-compose down
```

**URLs:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Health check: http://localhost:3001/health

#### Volumes

Les images uploadées sont persistées dans `./backend/uploads`

### 2. Kubernetes

#### Fichiers de Configuration

**namespace.yaml**
```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: nano-banana
```

**secret.yaml**
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: gemini-api-key
  namespace: nano-banana
type: Opaque
stringData:
  GOOGLE_API_KEY: your_gemini_api_key_here
```

**backend-deployment.yaml**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend
  namespace: nano-banana
spec:
  replicas: 3
  selector:
    matchLabels:
      app: backend
  template:
    metadata:
      labels:
        app: backend
    spec:
      containers:
      - name: backend
        image: nano-banana-backend:latest
        ports:
        - containerPort: 3001
        env:
        - name: GOOGLE_API_KEY
          valueFrom:
            secretKeyRef:
              name: gemini-api-key
              key: GOOGLE_API_KEY
        - name: NODE_ENV
          value: "production"
        resources:
          requests:
            memory: "512Mi"
            cpu: "500m"
          limits:
            memory: "1Gi"
            cpu: "1000m"
        volumeMounts:
        - name: uploads
          mountPath: /app/uploads
      volumes:
      - name: uploads
        persistentVolumeClaim:
          claimName: uploads-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: backend
  namespace: nano-banana
spec:
  selector:
    app: backend
  ports:
  - port: 3001
    targetPort: 3001
  type: ClusterIP
```

**frontend-deployment.yaml**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend
  namespace: nano-banana
spec:
  replicas: 2
  selector:
    matchLabels:
      app: frontend
  template:
    metadata:
      labels:
        app: frontend
    spec:
      containers:
      - name: frontend
        image: nano-banana-frontend:latest
        ports:
        - containerPort: 80
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
---
apiVersion: v1
kind: Service
metadata:
  name: frontend
  namespace: nano-banana
spec:
  selector:
    app: frontend
  ports:
  - port: 80
    targetPort: 80
  type: LoadBalancer
```

**ingress.yaml**
```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: nano-banana
  namespace: nano-banana
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
spec:
  tls:
  - hosts:
    - studio.yourdomain.com
    secretName: nano-banana-tls
  rules:
  - host: studio.yourdomain.com
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: backend
            port:
              number: 3001
      - path: /
        pathType: Prefix
        backend:
          service:
            name: frontend
            port:
              number: 80
```

#### Déploiement K8s

```bash
# Créer namespace
kubectl apply -f k8s/namespace.yaml

# Créer secret
kubectl apply -f k8s/secret.yaml

# Déployer backend
kubectl apply -f k8s/backend-deployment.yaml

# Déployer frontend
kubectl apply -f k8s/frontend-deployment.yaml

# Configurer ingress
kubectl apply -f k8s/ingress.yaml

# Vérifier
kubectl get pods -n nano-banana
kubectl get services -n nano-banana
```

### 3. Cloud Platforms

#### Google Cloud Run

**Backend:**
```bash
# Build image
cd backend
gcloud builds submit --tag gcr.io/PROJECT_ID/nano-banana-backend

# Deploy
gcloud run deploy nano-banana-backend \
  --image gcr.io/PROJECT_ID/nano-banana-backend \
  --platform managed \
  --region us-central1 \
  --set-env-vars GOOGLE_API_KEY=your_key \
  --allow-unauthenticated \
  --memory 1Gi \
  --cpu 2
```

**Frontend:**
```bash
# Build image
cd frontend
gcloud builds submit --tag gcr.io/PROJECT_ID/nano-banana-frontend

# Deploy
gcloud run deploy nano-banana-frontend \
  --image gcr.io/PROJECT_ID/nano-banana-frontend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

#### AWS ECS

**Task Definition:**
```json
{
  "family": "nano-banana",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "1024",
  "memory": "2048",
  "containerDefinitions": [
    {
      "name": "backend",
      "image": "your-ecr-repo/nano-banana-backend:latest",
      "portMappings": [
        {
          "containerPort": 3001,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "NODE_ENV",
          "value": "production"
        }
      ],
      "secrets": [
        {
          "name": "GOOGLE_API_KEY",
          "valueFrom": "arn:aws:secretsmanager:region:account:secret:gemini-api-key"
        }
      ]
    }
  ]
}
```

#### Vercel (Frontend uniquement)

```bash
# Installer Vercel CLI
npm i -g vercel

# Déployer frontend
cd frontend
vercel --prod

# Configurer variables d'environnement
vercel env add VITE_API_URL production
```

### 4. Monitoring & Observabilité

#### Prometheus + Grafana

**prometheus.yml**
```yaml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'nano-banana-backend'
    static_configs:
      - targets: ['backend:3001']
```

#### Sentry (Error Tracking)

**Backend:**
```typescript
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV
});
```

**Frontend:**
```typescript
import * as Sentry from '@sentry/react';

Sentry.init({
  dsn: process.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE
});
```

### 5. CDN Configuration

#### Cloudflare

1. Ajouter domaine à Cloudflare
2. Configurer DNS:
   - `studio.yourdomain.com` → Load Balancer IP
   - `api.yourdomain.com` → Backend IP

3. Page Rules:
   - `/uploads/*` → Cache Everything, Edge TTL 1 month
   - `/api/*` → Bypass cache

4. Image Optimization:
   - Activer Polish (Lossless)
   - Activer Mirage
   - WebP auto-conversion

### 6. Scaling Strategy

#### Horizontal Scaling

**Backend:**
- Min replicas: 2
- Max replicas: 10
- CPU threshold: 70%
- Memory threshold: 80%

**Frontend:**
- Min replicas: 2
- Max replicas: 5
- Static content → CDN

#### Vertical Scaling

**Production Specs:**
- Backend: 2 vCPU, 4GB RAM
- Frontend: 1 vCPU, 1GB RAM
- Database (si ajouté): 2 vCPU, 8GB RAM

### 7. Backup & Recovery

#### Images Backup

```bash
# Backup uploads directory
tar -czf uploads-backup-$(date +%Y%m%d).tar.gz backend/uploads/

# Upload to S3
aws s3 cp uploads-backup-*.tar.gz s3://your-bucket/backups/
```

#### Workflow Backup

Les workflows exportés en JSON peuvent être versionnés dans Git.

### 8. Security Checklist

- [ ] HTTPS activé (Let's Encrypt)
- [ ] API Key en secret (pas en env vars)
- [ ] CORS configuré (whitelist domains)
- [ ] Rate limiting activé
- [ ] File upload validation
- [ ] CSP headers configurés
- [ ] Helmet.js activé (backend)
- [ ] Input sanitization
- [ ] SQL injection protection (si DB)
- [ ] XSS protection

### 9. Performance Optimization

#### Backend
- Redis cache pour métadonnées
- Queue système pour générations parallèles
- Connection pooling
- Compression gzip

#### Frontend
- Code splitting
- Lazy loading nodes
- Image lazy loading
- Service Worker (PWA)

#### CDN
- Cloudflare pour images 4K
- Edge caching
- Brotli compression

### 10. Cost Estimation

**Google Cloud (mensuel):**
- Cloud Run Backend (2 instances): ~$50
- Cloud Run Frontend (2 instances): ~$30
- Cloud Storage (100GB): ~$2
- Gemini API (1000 images 4K): ~$100
- **Total: ~$182/mois**

**AWS (mensuel):**
- ECS Fargate Backend: ~$60
- ECS Fargate Frontend: ~$40
- S3 Storage (100GB): ~$2
- CloudFront CDN: ~$20
- Gemini API: ~$100
- **Total: ~$222/mois**

**Self-hosted (VPS):**
- VPS 4 vCPU, 8GB RAM: ~$40
- Cloudflare (free tier): $0
- Gemini API: ~$100
- **Total: ~$140/mois**

## Support Production

### Health Checks

```bash
# Backend health
curl https://api.yourdomain.com/health

# Expected response
{
  "status": "ok",
  "model": "gemini-3-pro-image-preview",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Logs

```bash
# Docker Compose
docker-compose logs -f backend
docker-compose logs -f frontend

# Kubernetes
kubectl logs -f deployment/backend -n nano-banana
kubectl logs -f deployment/frontend -n nano-banana
```

### Troubleshooting

**Problème: Génération lente**
- Vérifier quota Gemini API
- Augmenter replicas backend
- Activer queue système

**Problème: Upload failed**
- Vérifier permissions uploads/
- Augmenter MAX_FILE_SIZE
- Vérifier espace disque

**Problème: Out of memory**
- Augmenter memory limits
- Activer swap (si VPS)
- Réduire résolution par défaut
