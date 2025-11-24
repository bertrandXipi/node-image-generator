# Changelog

All notable changes to Nano Banana Studio will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-01-01

### Added
- Canvas nodal interactif avec React Flow
- 11 types de nodes (6 implémentés, 5 en squelette)
- Intégration Nano Banana 2 (Gemini 3 Pro Image)
- Support résolutions 1K, 2K, 4K
- Templates workflow prédéfinis
- Export images et workflows JSON
- Upload d'images de référence
- Système de génération asynchrone
- Interface dark mode professionnelle
- Documentation complète (README, ARCHITECTURE, QUICKSTART, DEPLOYMENT)

### Nodes Implémentés
- ✅ Text-to-Image Generator
- ✅ Image-to-Image Transform
- ✅ Multi-Image Fusion
- ✅ Background Remover/Replacer
- ✅ Relighting & Atmosphere
- ✅ Prompt Enhancer (LLM)

### Nodes En Développement
- ⏳ Localized Edit
- ⏳ Resolution Upscaler
- ⏳ Text Overlay Generator
- ⏳ Batch Processor
- ⏳ Character Reference Bank

### Infrastructure
- Docker + Docker Compose
- Kubernetes manifests
- CI/CD GitHub Actions
- Error handling middleware
- Health check endpoint

### Documentation
- Guide d'installation rapide
- Architecture détaillée
- Guide de déploiement (Docker, K8s, Cloud)
- Guide de contribution
- Exemples de prompts

## [Unreleased]

### Planned Features
- [ ] Historique versionné (Git-like pour images)
- [ ] Rollback vers générations précédentes
- [ ] Comparaison côte-à-côte
- [ ] Queue système avec Redis
- [ ] Cache métadonnées
- [ ] Intégration Shopify
- [ ] Intégration Google Drive
- [ ] Webhooks Zapier/Make
- [ ] PWA support
- [ ] Offline mode
- [ ] Collaborative editing
- [ ] Real-time sync
- [ ] User authentication
- [ ] Workspace management
- [ ] Analytics dashboard
- [ ] Cost tracking
- [ ] API rate limiting
- [ ] Batch optimization
- [ ] Auto-save workflows
- [ ] Keyboard shortcuts
- [ ] Undo/Redo
- [ ] Node search
- [ ] Node favorites
- [ ] Custom node creation
- [ ] Plugin system

### Known Issues
- Upload de fichiers > 10MB peut échouer (configurable via MAX_FILE_SIZE)
- Génération 4K peut prendre 15-20s (limitation API Gemini)
- Pas de persistance workflows (localStorage uniquement)
- Pas d'authentification utilisateur

### Breaking Changes
None yet (v1.0.0)

---

## Version History

- **1.0.0** (2024-01-01) - Initial release
