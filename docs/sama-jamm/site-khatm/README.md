# Page du site pour les invitations au khatm

L'app partage `https://sama-jamm-site.vercel.app/khatm/CODE`. Fichiers à copier à la racine du site (Vercel) :

| Fichier | Rôle |
| --- | --- |
| `khatm.html` | Page du lien : code, bouton « Ouvrir dans l'app », « Copier le code », lien App Store. |
| `vercel.json` | Envoie `/khatm/<code>` vers `khatm.html` et sert le fichier Apple en `application/json`. |
| `.well-known/apple-app-site-association` | Sans extension. Fait ouvrir l'app iPhone depuis le lien. |
| `.well-known/assetlinks.json` | Fait ouvrir l'app Android depuis le lien. Empreintes SHA-256 de la clé de signature de Play Console (actuelle et précédente). |

## À remplir avant de copier

- `apple-app-site-association` : Team ID `US4UK93AT3` déjà en place. Le numéro `6834012757` est l'identifiant App Store de l'app et sert au lien « Télécharger ».
- `assetlinks.json` : empreintes de Play Console › Intégrité de l'application › Signature d'application, relevées le 4 décembre 2026. À compléter si Google change de nouveau la clé de signature.

Sans l'association (Team ID), le lien s'ouvre dans le navigateur ; la page propose alors « Ouvrir dans l'app ».
