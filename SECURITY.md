# Sécurité - Nano Banana Studio

## ⚠️ IMPORTANT : Gestion des Secrets

### Fichiers à NE JAMAIS commiter

- `backend/.env` - Contient la clé API Gemini
- `frontend/.env` - Variables d'environnement frontend
- Tout fichier `.env*` (sauf `.env.example`)
- Dossier `backend/uploads/` - Images uploadées

### ✅ Vérification avant commit

```bash
# Vérifier qu'aucun secret n'est tracké
git status

# Si .env apparaît, le retirer immédiatement
git rm --cached backend/.env
git rm --cached frontend/.env
```

### 🔐 Configuration Sécurisée

#### Développement Local

Utiliser `backend/.env` (déjà dans .gitignore):
```env
GOOGLE_API_KEY=votre_clé_ici
```

#### Production

**Option 1: Variables d'environnement système**
```bash
export GOOGLE_API_KEY=votre_clé
```

**Option 2: Secrets Manager (recommandé)**
- Google Cloud Secret Manager
- AWS Secrets Manager
- HashiCorp Vault

**Option 3: Kubernetes Secrets**
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: gemini-api-key
type: Opaque
stringData:
  GOOGLE_API_KEY: votre_clé_ici
```

### 🚨 Si une clé a été exposée

1. **Révoquer immédiatement** la clé sur https://makersuite.google.com/app/apikey
2. Générer une nouvelle clé
3. Mettre à jour `.env` localement
4. Mettre à jour les secrets en production
5. Si commit Git contient la clé:
   ```bash
   # Nettoyer l'historique Git (ATTENTION: réécrit l'historique)
   git filter-branch --force --index-filter \
     "git rm --cached --ignore-unmatch backend/.env" \
     --prune-empty --tag-name-filter cat -- --all
   ```

### 🛡️ Bonnes Pratiques

1. **Rotation des clés**: Changer la clé API tous les 90 jours
2. **Accès minimal**: Limiter les permissions de la clé API
3. **Monitoring**: Surveiller l'utilisation de la clé
4. **Rate limiting**: Implémenter des limites par IP
5. **Logs**: Ne jamais logger les clés API

### 📋 Checklist Sécurité

- [ ] `.env` dans `.gitignore`
- [ ] `.env.example` sans valeurs réelles
- [ ] Clés API en secrets (pas en variables d'env)
- [ ] HTTPS activé en production
- [ ] CORS configuré (whitelist)
- [ ] Rate limiting activé
- [ ] Validation des uploads
- [ ] Sanitization des inputs
- [ ] Headers de sécurité (Helmet.js)

### 🔍 Audit de Sécurité

```bash
# Vérifier les dépendances vulnérables
npm audit

# Fix automatique
npm audit fix

# Scan des secrets dans le code
git secrets --scan
```

### 📞 Signaler une Vulnérabilité

Si vous découvrez une faille de sécurité:
1. **NE PAS** créer d'issue publique
2. Envoyer un email à: security@yourdomain.com
3. Inclure: description, impact, reproduction
4. Attendre confirmation avant divulgation publique

### 🔗 Ressources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Google Cloud Security Best Practices](https://cloud.google.com/security/best-practices)
- [Node.js Security Checklist](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html)
