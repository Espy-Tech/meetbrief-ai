# MeetBrief AI

Application fullstack qui transforme une transcription de réunion en résumé concis et liste de tâches avec responsables et échéances uniquement lorsqu'ils sont explicitement mentionnés.

## Fonctionnalités

- Saisie et validation d'une transcription (1 à 30 000 caractères).
- Exemple de transcription préchargé.
- Indicateur de chargement et conservation du texte en cas d'erreur.
- Résumé et tâches générés par OpenRouter avec un modèle configurable.
- Responsable et échéance facultatifs (`null` lorsqu'ils ne sont pas mentionnés).
- Message explicite lorsqu'aucune tâche n'a été identifiée.
- Validation côté serveur avec Zod et Structured Outputs.
- Clé API conservée côté serveur.

## Prérequis

- Node.js 20.9 ou supérieur.
- npm.
- Une clé API OpenRouter. Un modèle gratuit peut être utilisé pour les tests locaux.

## Installation locale

1. Cloner le dépôt ou extraire l'archive.
2. Installer les dépendances :

   ```bash
   npm install
   ```

3. Copier `.env.example` vers `.env.local` :

   ```bash
   cp .env.example .env.local
   ```

4. Ajouter votre clé API dans `.env.local` :

   ```env
   OPENROUTER_API_KEY=sk-or-v1-...
   OPENROUTER_MODEL=openrouter/free
   ```

   Le modèle est configurable. Pour tester gratuitement, utilisez `openrouter/free` ou un modèle OpenRouter dont l'identifiant se termine par `:free`.

5. Lancer le serveur de développement :

   ```bash
   npm run dev
   ```

6. Ouvrir [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` : serveur local.
- `npm run build` : build de production.
- `npm run start` : serveur de production après le build.
- `npm run lint` : vérification ESLint.

## Architecture

```text
Navigateur
  |
  | POST /api/summarize { transcript }
  v
Next.js Route Handler (serveur)
  |-- validation d'entrée Zod
  |-- instruction d'extraction stricte
  |-- appel OpenRouter (API compatible OpenAI)
  |-- Structured Outputs (JSON Schema)
  |-- validation de sortie Zod
  v
Réponse JSON { summary, tasks[] }
  |
  v
Interface : résumé + tâches
```

### Contrat API

`POST /api/summarize`

Corps :

```json
{ "transcript": "..." }
```

Réponse réussie :

```json
{
  "summary": "La première version doit être publiée vendredi.",
  "tasks": [
    { "description": "Préparer la maquette", "assignee": "Anya", "dueDate": null }
  ]
}
```

Les champs `assignee` et `dueDate` sont `null` si l'information n'est pas explicitement présente. Une date de livraison globale n'est pas automatiquement transformée en échéance individuelle.

## Déploiement sur Vercel

1. Pousser le projet sur GitHub.
2. Importer le dépôt depuis [Vercel](https://vercel.com/new).
3. Dans les paramètres du projet Vercel, ajouter `OPENROUTER_API_KEY` et `OPENROUTER_MODEL`.
4. Déployer.
5. Tester le site déployé avec une transcription, un texte vide et une transcription sans tâches.

Ne jamais committer `.env.local` ni exposer la clé dans une variable `NEXT_PUBLIC_*`.

## Tests manuels recommandés

1. Champ vide ou espaces uniquement : message de validation, aucun appel serveur.
2. Exemple fourni : résumé et tâches affichés.
3. « La première version sort vendredi. Léa préparera le logo. » : ne pas attribuer vendredi comme échéance de Léa.
4. « Nous avons discuté du budget et du calendrier, sans attribuer d'action. » : liste de tâches vide et message explicite.
5. Clé API absente ou invalide : message d'erreur et texte conservé.
6. Erreur réseau : message d'erreur et possibilité de réessayer.

## Choix techniques

- **Next.js App Router** : frontend et endpoint backend dans un seul projet, facile à déployer.
- **TypeScript** : types explicites pour les données échangées.
- **OpenRouter** : API compatible OpenAI avec modèle configurable et option gratuite pour les tests.
- **Structured Outputs** : format de réponse imposé par JSON Schema.
- **Zod** : validation côté serveur des entrées et de la sortie du modèle.
- **CSS personnalisé** : interface légère, responsive et sans dépendance UI lourde.

## Limites de cette version

- Pas de connexion utilisateur ni d'historique persistant.
- Pas de base de données.
- Pas de limitation de débit (rate limiting) ni de quota par utilisateur.
- La qualité dépend de la transcription et du modèle choisi.
- Une date relative (« vendredi ») n'est pas convertie en date calendaire.
- Les erreurs sont journalisées côté serveur, sans outil de monitoring externe.

## Améliorations possibles

- Authentification et historique des réunions.
- Rate limiting, quotas et protection anti-abus.
- Tests automatisés unitaires et end-to-end.
- Export PDF / Markdown et partage des comptes rendus.
- Détection de langue plus robuste et prise en charge de longues transcriptions.
- Évaluations sur un jeu de transcriptions annotées pour mesurer les tâches manquées et les informations inventées.
- Politique de conservation, consentement et suppression des transcriptions adaptée aux clients.

## Confidentialité

L'application ne stocke pas volontairement les transcriptions dans une base de données. Avant une utilisation en production, il faut toutefois vérifier les conditions de conservation et de traitement des données du fournisseur, informer les utilisateurs et définir une politique de confidentialité appropriée.
