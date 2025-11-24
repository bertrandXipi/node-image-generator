# Nano Banana Studio - Quick Start

## Installation Rapide

### 1. Prérequis
- Node.js 20+
- Clé API Google Gemini ([obtenir ici](https://makersuite.google.com/app/apikey))

### 2. Installation

```bash
# Cloner le projet
git clone <repo-url>
cd nano-banana-studio

# Installer les dépendances
npm install

# Installer les dépendances des workspaces
cd shared && npm install && cd ..
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

### 3. Configuration Backend

Créer `backend/.env`:
```env
GOOGLE_API_KEY=votre_clé_gemini_ici
PORT=3001
NODE_ENV=development
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760
```

### 4. Lancer l'Application

```bash
# Depuis la racine du projet
npm run dev
```

Cela lance simultanément:
- Backend API sur http://localhost:3001
- Frontend sur http://localhost:3000

## Utilisation

### Créer votre premier workflow

1. **Ajouter un node**
   - Cliquez sur un bouton dans la toolbar (ex: "Text to Image")
   - Le node apparaît sur le canvas

2. **Configurer le node**
   - Entrez votre prompt: "Artisanal cheese on wooden board, 4K"
   - Choisissez ratio (3:2) et résolution (4K)
   - Cliquez "Générer"

3. **Connecter des nodes**
   - Glissez depuis le point de sortie (droite) d'un node
   - Vers le point d'entrée (gauche) d'un autre node
   - Les données circulent automatiquement

4. **Utiliser les templates**
   - Panneau droit: cliquez sur un template prédéfini
   - Les nodes se créent automatiquement avec connexions

### Nodes Disponibles

#### Génération
- **Text to Image** ✨ - Génération depuis prompt
- **Image Transform** 🔄 - Transformation d'image existante
- **Multi Fusion** 🎭 - Fusion de 2-14 images

#### Édition
- **Background** 🎨 - Supprimer/remplacer fond
- **Relighting** 💡 - Changer l'éclairage
- **Local Edit** ✏️ - Édition zone spécifique

#### Post-traitement
- **Upscaler** 📐 - Montée en résolution
- **Text Overlay** 📝 - Ajout texte intégré

#### Utilitaires
- **Prompt AI** 🤖 - Amélioration automatique de prompt
- **Batch** ⚡ - Génération en série
- **Character** 👤 - Référence personnage

### Exemples de Prompts

**E-commerce Produit:**
```
Professional product photography of [PRODUCT], white studio background,
soft diffused lighting, 4K resolution, commercial quality
```

**Food Photography:**
```
Artisanal [DISH] on rustic wooden table, natural window light,
shallow depth of field, food styling, warm color grading, 4K
```

**Lifestyle Staging:**
```
[PRODUCT] in modern [SETTING], lifestyle photography,
natural ambient lighting, editorial style, high-end composition
```

## Workflows Prédéfinis

### E-commerce Product Shot
```
Prompt → Text-to-Image (2K) → Background Remover → Upscaler (4K)
```
Résultat: Photo produit détourée en 4K sur fond transparent

### Food Lifestyle
```
Photo brute → Image Transform → Relighting → Text Overlay
```
Résultat: Mise en scène culinaire avec nom du plat

### Multi-Angle Pack
```
Prompt → Text-to-Image (vue face)
      → Image Transform (vue 45°)
      → Image Transform (vue dessus)
```
Résultat: 3 angles du même produit

## Export

### Images
- Cliquez sur "Export" (bas droite)
- "Toutes les Images" télécharge tous les outputs

### Workflow
- "Workflow JSON" sauvegarde la configuration complète
- Réimportable pour réutilisation

## Capacités Nano Banana 2

### Résolutions
- **1K**: Prototypage rapide (~5-8s)
- **2K**: Production standard (~8-12s)
- **4K**: Print haute qualité (~12-18s)

### Texte Parfait
Le modèle génère du texte lisible nativement:
```
"Product packaging with text 'CHOCOLAT BASQUE' in gold foil,
elegant serif font, centered on wrapper"
```

### Cohérence Personnages
Utilisez Character Reference pour maintenir le même visage:
```
1. Créer node "Character Reference" avec photo
2. Connecter à "Batch Processor"
3. Générer plusieurs scènes avec le même personnage
```

### Fusion Multi-Images
Combinez jusqu'à 14 images:
```
"Combine character from image 1 with background from image 2,
add lighting atmosphere from image 3"
```

## Troubleshooting

### Erreur API Key
```
Error: API key not configured
```
→ Vérifiez `backend/.env` contient `GOOGLE_API_KEY`

### Upload Failed
```
Error: File too large
```
→ Augmentez `MAX_FILE_SIZE` dans `.env` (en bytes)

### Génération Lente
- Résolution 4K prend 12-18s (normal)
- Utilisez 2K pour itération rapide
- Batch processing parallélise les générations

### Node ne se connecte pas
- Vérifiez compatibilité des types (image → image)
- Certains nodes nécessitent des inputs spécifiques

## Prochaines Étapes

1. **Implémenter nodes restants**
   - Localized Edit
   - Upscaler
   - Text Overlay
   - Batch Processor
   - Character Reference

2. **Ajouter historique versionné**
   - Rollback vers générations précédentes
   - Comparaison côte-à-côte

3. **Intégrations**
   - Shopify media library
   - Google Drive auto-sync
   - Webhooks Zapier/Make

4. **Optimisations**
   - Queue système pour générations parallèles
   - Cache Redis pour métadonnées
   - CDN pour delivery 4K

## Support

- Documentation complète: `ARCHITECTURE.md`
- Types API: `shared/src/types.ts`
- Exemples nodes: `frontend/src/components/nodes/`
