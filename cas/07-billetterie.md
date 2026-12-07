# Cas 07 : Billetterie d'une salle de concert

## Contexte

Une salle de concert de 600 places vend ses billets en ligne avec paiement par carte. Pour les dates les plus attendues, la mise en vente est annoncée plusieurs jours à l'avance et provoque un afflux soudain d'acheteurs.

## Qui l'utilise

- **Acheteurs** : choisissent un tarif, réservent leurs places et paient en ligne.
- **Équipe de la salle** : suit les ventes, gère les tarifs et exporte la liste des billets.
- **Contrôle à l'entrée** : scanne les billets le soir du concert.

## Ordres de grandeur

- 600 places par concert, environ 100 concerts par an.
- Jusqu'à 2 000 personnes connectées en même temps à l'ouverture des ventes, à 18 h.
- La moitié des places part dans les dix premières minutes.

*Ces chiffres sont un point de départ : complète-les avec tes propres estimations en notant ton calcul.*

## Contrainte

Aucune place ne peut être vendue deux fois, et un paiement accepté ne doit jamais être perdu.

## Question pour aller plus loin

Combien d'écritures par seconde l'ouverture des ventes produit-elle réellement ?
