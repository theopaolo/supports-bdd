# Cas 01 : Prise de rendez-vous pour un cabinet médical

## Contexte

Un cabinet de quatre médecins généralistes veut proposer la prise de rendez-vous en ligne. Les patients choisissent un médecin et un créneau libre, puis reçoivent un rappel la veille.

## Qui l'utilise

- **Patients** : consultent les créneaux disponibles, réservent un rendez-vous et peuvent l'annuler.
- **Médecins** : suivent leur emploi du temps et bloquent des plages horaires.
- **Secrétariat** : gère les urgences, déplace des rendez-vous et saisit les demandes reçues par téléphone.

## Ordres de grandeur

- 2 500 patients suivis par le cabinet.
- Environ 120 rendez-vous par jour, sur des créneaux de 20 minutes.
- Pic de réservations le matin entre 8 h et 10 h.

*Ces chiffres sont un point de départ : complète-les avec tes propres estimations en notant ton calcul.*

## Contrainte

Un même créneau ne peut jamais être attribué à deux patients. L'application manipule des données de santé et les coordonnées personnelles des patients, strictement encadrées par le RGPD.

## Question pour aller plus loin

Comment garantir qu'un créneau ne soit pas attribué à deux personnes qui valident à la même seconde ?
