# Entraînement : Plusieurs copies des mêmes données

Chapitre du cours : [Plusieurs copies des mêmes données](https://carnet.ludique.dev/bdd/06-plusieurs-copies/)

## Questions

1. Quelle différence y a-t-il entre l'expiration et l'invalidation d'un cache ?
2. Quelle différence y a-t-il entre la réplication synchrone et la réplication asynchrone ?
3. Chloé ajoute une contribution, recharge la page et ne la voit pas. Explique pourquoi et propose une solution.
4. Une base a deux répliques. Un programme exécute par erreur `DELETE FROM contributions;`. Les répliques permettent-elles de récupérer les données ?
5. Selon le théorème CAP, que doit choisir un système pendant une coupure réseau entre ses copies ?

## Réponses

1. Avec l'expiration, chaque réponse a une durée de vie, et on accepte un retard égal à cette durée. Avec l'invalidation, l'application efface la réponse dès qu'une écriture la concerne : le retard disparaît, mais un oubli laisse une page fausse.
2. En mode synchrone, la principale attend qu'une réplique ait reçu la modification avant de confirmer : aucune écriture confirmée n'est perdue, mais chaque écriture est plus lente. En mode asynchrone, elle confirme tout de suite : les écritures sont rapides, mais une panne peut faire perdre les dernières.
3. La lecture est partie vers une réplique qui n'avait pas encore reçu la modification. Solutions : lire sur la principale pendant quelques secondes après une écriture de Chloé, ou afficher la valeur envoyée sans attendre de la relire.
4. Non. La suppression est copiée sur les répliques en moins d'une seconde. Seule une sauvegarde gardée à part permet de revenir à l'état d'avant l'erreur.
5. Il doit choisir entre refuser de répondre tant que les copies ne peuvent pas se mettre d'accord, et répondre quand même avec une valeur qui peut être ancienne.
