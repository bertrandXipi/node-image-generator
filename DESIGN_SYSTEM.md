# Design System - Nano Banana Studio

## Principes de design

### Style général
- **Minimaliste** : Interface sobre, sans fioritures
- **Sombre** : Fond noir/gris foncé (#000, #1a1a1a, #2a2a2a)
- **Cohérent** : Tous les composants suivent les mêmes règles

## Icônes

### ⚠️ RÈGLE ABSOLUE : ICÔNES SVG BLANCHES UNIQUEMENT

**JAMAIS d'emojis** (❌ 📋 🔄 ⬇️ ✕ etc.)

**TOUJOURS des SVG** avec `stroke="currentColor"` et `strokeWidth="2"`

### Exemples d'icônes à utiliser

#### Copier
```tsx
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
</svg>
```

#### Recréer / Rafraîchir
```tsx
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
  <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/>
</svg>
```

#### Télécharger
```tsx
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
</svg>
```

#### Supprimer
```tsx
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
  <polyline points="3 6 5 6 21 6"/>
  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
</svg>
```

#### Zoom +
```tsx
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
  <line x1="12" y1="5" x2="12" y2="19"/>
  <line x1="5" y1="12" x2="19" y2="12"/>
</svg>
```

#### Zoom -
```tsx
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
  <line x1="5" y1="12" x2="19" y2="12"/>
</svg>
```

#### Fermer (X)
```tsx
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
  <line x1="18" y1="6" x2="6" y2="18"/>
  <line x1="6" y1="6" x2="18" y2="18"/>
</svg>
```

#### Flèche gauche
```tsx
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
  <polyline points="15 18 9 12 15 6"/>
</svg>
```

#### Flèche droite
```tsx
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
  <polyline points="9 18 15 12 9 6"/>
</svg>
```

#### Coche (validation)
```tsx
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
  <polyline points="20 6 9 17 4 12"/>
</svg>
```

## Boutons

### Style standard
```css
.button {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.8);
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 8px;
}

.button:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.2);
  color: white;
}

.button svg {
  width: 16px;
  height: 16px;
}
```

### Bouton actif/validé (vert)
```css
.button.active {
  background: rgba(52, 211, 153, 0.2);
  border-color: rgba(52, 211, 153, 0.4);
  color: #34d399;
}
```

### Bouton danger (rouge)
```css
.button.danger {
  background: rgba(255, 59, 48, 0.1);
  border-color: rgba(255, 59, 48, 0.2);
  color: #ff3b30;
}
```

## Couleurs

### Fond
- Noir pur : `#000`
- Gris très foncé : `#0a0a0a`, `#1a1a1a`
- Gris foncé : `#2a2a2a`
- Gris moyen : `#333`

### Texte
- Blanc : `white` ou `rgba(255, 255, 255, 1)`
- Gris clair : `rgba(255, 255, 255, 0.8)`
- Gris moyen : `rgba(255, 255, 255, 0.6)`
- Gris foncé : `rgba(255, 255, 255, 0.4)`

### Accents
- Bleu/violet (principal) : `#667eea`
- Vert (succès) : `#34d399`
- Rouge (danger) : `#ff3b30`

### Transparences
- Fond léger : `rgba(255, 255, 255, 0.05)`
- Bordure légère : `rgba(255, 255, 255, 0.1)`
- Bordure moyenne : `rgba(255, 255, 255, 0.2)`

## Espacements

- Petit : `8px` ou `0.5rem`
- Moyen : `12px` ou `0.75rem`
- Grand : `16px` ou `1rem`
- Très grand : `20px` ou `1.25rem`

## Bordures

- Rayon standard : `6px` ou `8px`
- Rayon rond : `50%` (pour boutons circulaires)
- Épaisseur : `1px`

## Transitions

```css
transition: all 0.2s;
```

## Images

### Vignettes
- `object-fit: contain` pour voir l'image entière
- Jamais `object-fit: cover` sauf cas spécifique

### Grilles
- Gap : `12px` minimum
- Colonnes : `repeat(auto-fill, minmax(150px, 1fr))`

## À NE JAMAIS FAIRE

❌ Utiliser des emojis comme icônes
❌ Utiliser des gradients colorés (sauf cas très spécifique)
❌ Utiliser des couleurs vives en fond
❌ Mettre du texte sans icône SVG
❌ Utiliser `object-fit: cover` par défaut
