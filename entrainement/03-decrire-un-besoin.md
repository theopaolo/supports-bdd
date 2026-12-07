# Entraînement : Décrire un besoin

Chapitre associé : [Décrire un besoin](https://carnet.ludique.dev/bdd/03-decrire-un-besoin/)

## Questions

1. Traduis l'action "un visiteur cherche un objet par mot-clé" en une question précise posée aux données.
2. Une application compte 300 membres. Chacun ouvre 20 pages par jour et fait 1 modification par jour. Calcule les lectures, les écritures et le rapport entre les deux.
3. Une table contiendra 50 000 lignes de 200 octets. Quel volume cela représente-t-il ?
4. Parmi ces données, lesquelles demandent une cohérence forte : le nombre de vues d'un article, le stock d'un produit, la liste des derniers commentaires, une réservation de salle ?
5. Quelle est la différence entre une contrainte et un critère ?

## Réponses

1. Retrouver les objets dont le titre ou la description contient ce mot-clé, triés par pertinence.
2. Lectures : 300 × 20 = **6 000 par jour**. Écritures : 300 × 1 = **300 par jour**. Soit un rapport de **20 lectures pour 1 écriture** (6 000 / 300).
3. 50 000 × 200 = 10 000 000 d'octets, soit **10 mégaoctets**. Même en triplant ce chiffre pour tenir compte des index, le volume reste très léger.
4. **Le stock d'un produit** et **la réservation de salle** : une erreur mènerait à vendre deux fois le même article ou à réserver deux fois le même créneau. Pour le nombre de vues ou les derniers commentaires, quelques secondes de retard ne gênent personne.
5. Une **contrainte** élimine d'emblée les options incompatibles (par exemple un hébergement obligatoire en Europe). Un **critère** sert ensuite à départager les options restantes (coût, simplicité, compétences de l'équipe).
