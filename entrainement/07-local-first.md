# Entraînement : Local-first et synchronisation

Chapitre du cours : [Local-first et synchronisation](https://carnet.ludique.dev/bdd/07-local-first/)

## Questions

1. Dans une interface optimiste, que se passe-t-il quand le serveur refuse une modification ?
2. Décris les quatre étapes d'un moteur de synchronisation.
3. Choisis une stratégie de gestion de conflit pour chaque situation :
   - deux personnes réservent la même salle hors connexion
   - deux personnes écrivent dans le même paragraphe d'un texte
   - deux personnes changent le nom d'un projet
4. Pourquoi un CRDT ne suffit-il pas pour une réservation de salle ?
5. Sur un réseau mobile, l'aller-retour vers le serveur prend 250 millisecondes et le serveur met 20 millisecondes à répondre. Combien de temps attend un clic dans une application classique, et dans une application qui lit une copie locale ?

## Réponses

1. L'interface a déjà affiché le résultat. Elle revient en arrière, retire la modification affichée et prévient la personne avec un message.
2. D'abord, le moteur télécharge les données utiles dans une copie locale. Ensuite, il écrit chaque modification dans la copie locale, met l'interface à jour et ajoute la modification à une file d'envoi. Puis il envoie la file au serveur, qui vérifie, enregistre et ordonne les modifications. Enfin, le serveur transmet les modifications aux autres appareils, qui les appliquent à leur copie locale.
3. Salle : une règle métier vérifiée par le serveur, qui refuse la seconde réservation. Texte : une fusion automatique par CRDT. Nom du projet : la dernière écriture l'emporte, ou un choix humain si la perte d'un nom est gênante.
4. Un CRDT garantit que toutes les copies arrivent au même résultat, pas que ce résultat respecte les règles de l'application. Il fusionnerait sans erreur deux réservations incompatibles. Il faut une autorité, en général un serveur, pour appliquer la règle.
5. Application classique : 250 plus 20, soit 270 millisecondes. Application avec copie locale : quelques millisecondes, puisque l'interface lit et écrit la copie locale sans attendre le réseau.
