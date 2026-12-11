<p align="center">
  <img src="www/icons/icon-192.png" width="96" height="96" alt="Logo Glyco">
</p>

<h1 align="center">Glyco</h1>

<p align="center">Calculateur de dose d'insuline rapide, simple et entièrement paramétrable.</p>

## Présentation

Glyco calcule la dose d'insuline rapide à injecter à partir d'un relevé de glycémie (en g/L). Il suffit de saisir son taux :

- le moment du repas (matin, midi, soir) est détecté automatiquement selon l'heure, et reste modifiable d'un geste ;
- la dose est calculée à partir de la dose normale du moment et du palier de correction correspondant ;
- une échelle colorée montre le palier dans lequel on se trouve ;
- l'interrupteur « Je ne prends pas de repas » rappelle qu'il n'y a pas d'injection d'insuline rapide sans repas ;
- le rappel de l'insuline lente est mis en avant au bon moment de la journée ;
- les cinq derniers calculs restent visibles.

Sur Android, Glyco ajoute aussi :

- un **widget** d'écran d'accueil avec le moment du repas, la dose normale et le dernier calcul ;
- une **notification de rappel** quotidienne pour l'insuline lente, à l'heure choisie.

Tout se règle dans l'application : noms des insulines, doses normales, horaires des repas, paliers de correction, insuline lente et seuil d'alerte de glycémie basse. Les réglages restent sur l'appareil, sans compte ni serveur, et l'application fonctionne hors ligne. Ils peuvent être protégés par un code à 4 chiffres et transférés sur un autre téléphone grâce à un code de sauvegarde (Réglages › Sauvegarde).

## Installation

### Android (APK)

Chaque version publiée contient un fichier `Glyco.apk` dans la page **Releases** du dépôt. Téléchargez-le sur le téléphone puis ouvrez-le (Android demande d'autoriser l'installation depuis cette source).

Chaque push sur `main` publie aussi une préversion (`vX.Y.Z-dev.N`) avec son APK.

### Android avec Obtainium (mises à jour automatiques)

[Obtainium](https://github.com/ImranR98/Obtainium) installe et met à jour Glyco directement depuis les releases GitHub :

1. Dans Obtainium, touchez **Ajouter une application** et collez l'adresse du dépôt.
2. Pour suivre le développement, activez **Inclure les préversions** : chaque push sur `main` publie une préversion `vX.Y.Z-dev.N`.
3. Pour ne recevoir que les versions stables, laissez l'option désactivée.

Toutes les versions sont signées avec la même clé, ce qui permet les mises à jour sans perdre les réglages.

### Web app (Android, iPhone, ordinateur)

Le dossier `www` est publié sur GitHub Pages. Ouvrez l'adresse du site puis :

- **Android (Chrome)** : menu ⋮, puis « Installer l'application » ;
- **iPhone (Safari)** : bouton Partager, puis « Sur l'écran d'accueil » ;
- **Ordinateur (Chrome, Edge)** : icône d'installation dans la barre d'adresse.

## Développement

Prérequis : Node.js 24, JDK 21 et le SDK Android (pour la compilation de l'APK).

```bash
npm install
npm test                 # tester le calcul des doses
npm run serve            # tester la web app en local
npm run android:sync     # copier www/ dans le projet Android
npm run android:build    # compiler un APK de debug
```

Le calcul des doses est isolé dans `www/calc.js` et couvert par les tests de `tests/`, exécutés avant chaque compilation de l'APK.

Le projet Android (Capacitor) se trouve dans `android/` et s'ouvre directement dans Android Studio. Les icônes et l'écran de démarrage sont générés à partir du dossier `assets/` avec `npm run android:icons`.

### Signature des APK

La CI signe l'APK de release si les secrets suivants sont définis dans le dépôt : `GLYCO_KEYSTORE_BASE64` (keystore encodé en base64), `GLYCO_KEYSTORE_PASSWORD`, `GLYCO_KEY_ALIAS` et `GLYCO_KEY_PASSWORD`. Sans eux, un APK de debug est produit. Gardez toujours la même clé : Android refuse une mise à jour signée par une autre clé.

### Publier une version

```bash
git tag v1.0.0
git push origin v1.0.0
```

L'APK signé est alors joint automatiquement à la release.

## Structure

```
www/            application (HTML, CSS, JS), calcul (calc.js), manifeste PWA, service worker, icônes, polices
tests/          tests automatiques du calcul
android/        projet Android natif (Capacitor), widget et plugin associé
assets/         sources des icônes et de l'écran de démarrage
.github/        compilation de l'APK et déploiement GitHub Pages
```

## Avertissement

Glyco applique uniquement le protocole saisi dans ses réglages, tel qu'il figure sur la prescription. Il ne remplace pas l'avis d'un médecin : en cas de doute, de glycémie inhabituelle ou de malaise, suivez les consignes de l'équipe soignante.

## Auteurs

- **Lukas Vachet** : auteur
- **Claude** (Anthropic) : co-auteur

Distribué sous licence MIT.
