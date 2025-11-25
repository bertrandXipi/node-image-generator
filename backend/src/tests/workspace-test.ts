/**
 * Tests unitaires pour la sauvegarde des workspaces
 * Lance avec: npx tsx src/tests/workspace-test.ts
 */

import axios from 'axios';
import fs from 'fs';
import path from 'path';
import os from 'os';

const API_BASE = 'http://localhost:3001/api';

// Couleurs pour le terminal
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

// Statistiques
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

// Helper pour les tests
async function test(name: string, fn: () => Promise<void>) {
  totalTests++;
  try {
    await fn();
    console.log(`${colors.green}✓${colors.reset} ${name}`);
    passedTests++;
  } catch (error: any) {
    console.log(`${colors.red}✗${colors.reset} ${name}`);
    console.log(`  ${colors.red}Error: ${error.message}${colors.reset}`);
    failedTests++;
  }
}

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual(actual: any, expected: any, message: string) {
  if (actual !== expected) {
    throw new Error(`${message}\n  Expected: ${expected}\n  Actual: ${actual}`);
  }
}

function assertNotNull(value: any, message: string) {
  if (value === null || value === undefined) {
    throw new Error(message);
  }
}

// Tests
async function runTests() {
  console.log(`\n${colors.blue}🧪 Tests unitaires - Workspaces${colors.reset}\n`);

  const testWorkspaceName = `test-${Date.now()}`;
  let workspaceId: number;

  // Test 1: Vérifier que l'API est accessible
  await test('API accessible', async () => {
    const response = await axios.get(`${API_BASE.replace('/api', '')}/health`);
    assert(response.status === 200, 'API doit répondre avec status 200');
    assertEqual(response.data.status, 'ok', 'API doit retourner status ok');
  });

  // Test 2: Créer un nouveau workspace
  await test('Créer un nouveau workspace', async () => {
    const response = await axios.post(`${API_BASE}/workspaces`, {
      name: testWorkspaceName
    });
    assert(response.data.success, 'Création doit réussir');
    assertNotNull(response.data.workspace, 'Workspace doit être retourné');
    assertEqual(response.data.workspace.name, testWorkspaceName, 'Nom doit correspondre');
    workspaceId = response.data.workspace.id;
  });

  // Test 3: Empêcher la création d'un workspace en double
  await test('Empêcher la création d\'un workspace en double', async () => {
    try {
      await axios.post(`${API_BASE}/workspaces`, {
        name: testWorkspaceName
      });
      throw new Error('Devrait échouer');
    } catch (error: any) {
      assert(error.response?.status === 409, 'Devrait retourner 409 Conflict');
      assertEqual(error.response?.data.error, 'Workspace already exists', 'Message d\'erreur correct');
    }
  });

  // Test 4: Récupérer la liste des workspaces
  await test('Récupérer la liste des workspaces', async () => {
    const response = await axios.get(`${API_BASE}/workspaces`);
    assert(response.data.success, 'Récupération doit réussir');
    assert(Array.isArray(response.data.workspaces), 'Doit retourner un tableau');
    const found = response.data.workspaces.find((w: any) => w.name === testWorkspaceName);
    assertNotNull(found, 'Workspace créé doit être dans la liste');
  });

  // Test 5: Charger un workspace vide
  await test('Charger un workspace vide', async () => {
    const response = await axios.get(`${API_BASE}/workspaces/${testWorkspaceName}`);
    assert(response.data.success, 'Chargement doit réussir');
    assertEqual(response.data.workspace.name, testWorkspaceName, 'Nom doit correspondre');
    assert(Array.isArray(response.data.workspace.nodes), 'Nodes doit être un tableau');
    assertEqual(response.data.workspace.nodes.length, 0, 'Workspace doit être vide');
  });

  // Test 6: Sauvegarder des données dans le workspace
  await test('Sauvegarder des données dans le workspace', async () => {
    const testNodes = [
      {
        id: 'node-1',
        type: 'customNode',
        position: { x: 100, y: 100 },
        data: {
          id: 'node-1',
          type: 'text-to-image',
          label: 'Test Node',
          outputs: [],
          history: []
        }
      }
    ];
    const testEdges = [
      {
        id: 'edge-1',
        source: 'node-1',
        target: 'node-2'
      }
    ];
    const testViewport = { x: 0, y: 0, zoom: 1 };

    const response = await axios.put(`${API_BASE}/workspaces/${testWorkspaceName}`, {
      nodes: testNodes,
      edges: testEdges,
      viewport: testViewport
    });
    assert(response.data.success, 'Sauvegarde doit réussir');
  });

  // Test 7: Recharger le workspace et vérifier les données
  await test('Recharger le workspace et vérifier les données', async () => {
    const response = await axios.get(`${API_BASE}/workspaces/${testWorkspaceName}`);
    assert(response.data.success, 'Chargement doit réussir');
    assertEqual(response.data.workspace.nodes.length, 1, 'Doit contenir 1 node');
    assertEqual(response.data.workspace.edges.length, 1, 'Doit contenir 1 edge');
    assertEqual(response.data.workspace.nodes[0].id, 'node-1', 'Node ID doit correspondre');
    assertNotNull(response.data.workspace.viewport, 'Viewport doit être sauvegardé');
  });

  // Test 8: Définir comme workspace actuel
  await test('Définir comme workspace actuel', async () => {
    const response = await axios.post(`${API_BASE}/workspaces/${testWorkspaceName}/set-current`);
    assert(response.data.success, 'Définir actuel doit réussir');
  });

  // Test 9: Récupérer le workspace actuel
  await test('Récupérer le workspace actuel', async () => {
    const response = await axios.get(`${API_BASE}/workspaces/current`);
    assert(response.data.success, 'Récupération doit réussir');
    assertNotNull(response.data.workspace, 'Workspace actuel doit exister');
    assertEqual(response.data.workspace.name, testWorkspaceName, 'Nom doit correspondre');
  });

  // Test 10: Vérifier l'isolation entre workspaces
  await test('Vérifier l\'isolation entre workspaces', async () => {
    const workspace2Name = `test-isolation-${Date.now()}`;

    // Créer un deuxième workspace
    await axios.post(`${API_BASE}/workspaces`, { name: workspace2Name });

    // Charger le deuxième workspace
    const response2 = await axios.get(`${API_BASE}/workspaces/${workspace2Name}`);
    assertEqual(response2.data.workspace.nodes.length, 0, 'Nouveau workspace doit être vide');

    // Vérifier que le premier workspace a toujours ses données
    const response1 = await axios.get(`${API_BASE}/workspaces/${testWorkspaceName}`);
    assertEqual(response1.data.workspace.nodes.length, 1, 'Premier workspace doit conserver ses données');

    // Nettoyer
    await axios.delete(`${API_BASE}/workspaces/${workspace2Name}`);
  });

  // Test 11: Vérifier que la base de données existe
  await test('Vérifier que la base de données existe', async () => {
    const dbPath = path.join(os.homedir(), 'Downloads', 'nano', 'nano-banana.db');
    assert(fs.existsSync(dbPath), 'Base de données doit exister');
    const stats = fs.statSync(dbPath);
    assert(stats.size > 0, 'Base de données ne doit pas être vide');
  });

  // Test 12: Vérifier que le dossier images existe
  await test('Vérifier que le dossier images existe', async () => {
    const imagesDir = path.join(os.homedir(), 'Downloads', 'nano', 'images');
    assert(fs.existsSync(imagesDir), 'Dossier images doit exister');
  });

  // Test 13: Supprimer le workspace de test
  await test('Supprimer le workspace de test', async () => {
    const response = await axios.delete(`${API_BASE}/workspaces/${testWorkspaceName}`);
    assert(response.data.success, 'Suppression doit réussir');
  });

  // Test 14: Vérifier que le workspace supprimé n'existe plus
  await test('Vérifier que le workspace supprimé n\'existe plus', async () => {
    try {
      await axios.get(`${API_BASE}/workspaces/${testWorkspaceName}`);
      throw new Error('Le workspace devrait avoir été supprimé');
    } catch (error: any) {
      assert(error.response?.status === 404, 'Devrait retourner 404 Not Found');
    }
  });

  // Résumé
  console.log(`\n${colors.blue}────────────────────────────────${colors.reset}`);
  console.log(`${colors.blue}Résumé:${colors.reset}`);
  console.log(`  Total: ${totalTests}`);
  console.log(`  ${colors.green}Passés: ${passedTests}${colors.reset}`);
  if (failedTests > 0) {
    console.log(`  ${colors.red}Échoués: ${failedTests}${colors.reset}`);
    process.exit(1);
  } else {
    console.log(`  ${colors.green}✓ Tous les tests ont réussi !${colors.reset}\n`);
  }
}

// Exécuter les tests
runTests().catch(error => {
  console.error(`${colors.red}Erreur fatale:${colors.reset}`, error);
  process.exit(1);
});
