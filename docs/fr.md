# SEAT / CUPRA

Suivez et pilotez vos SEAT et CUPRA électriques (Born, Tavascan) depuis Gladys, via le cloud du constructeur (connexion internet nécessaire).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **SEAT / CUPRA** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l’intégration apparaît dans la liste.

## Configuration

Ouvrez l’onglet **Configuration**, choisissez la marque (CUPRA ou SEAT), puis saisissez l’e-mail et le mot de passe de votre compte My CUPRA / My SEAT. La voiture doit déjà être associée à ce compte dans l’application. **Tester la connexion** permet de les vérifier. L’intervalle de rafraîchissement (5 minutes par défaut) et le seuil de batterie faible (20 % par défaut) sont réglables.

## Utilisation

Lancez une recherche dans l’onglet **Appareils** : chaque véhicule du compte est trouvé comme un appareil, nommé d’après la voiture. Ses fonctions : niveau de batterie, autonomie électrique, chargeur branché, charge (interrupteur), climatisation (interrupteur), température intérieure, kilométrage, verrouillé, porte ouverte. Ajoutez-le à vos tableaux de bord et scènes comme tout appareil.

## Scènes et tableaux de bord

**Déclencheurs** : _Charge terminée_, _Batterie faible_, _Chargeur branché_, chacun avec un filtre de véhicule et le niveau de batterie en variable de scène. **Actions** : _Piloter un véhicule_ (lancer/arrêter la charge ou la climatisation) et _Rafraîchir les véhicules_. **Widget** : _État du véhicule_ affiche batterie, autonomie, chargeur, charge et portes du véhicule choisi, avec des boutons de lancement/arrêt de charge.

## Limites

Le constructeur ne publie pas d’API officielle : l’intégration utilise le même cloud que les applications mobiles, qui peut changer sans préavis. Le verrouillage et le déverrouillage ne sont pas proposés. Votre mot de passe est conservé par Gladys et envoyé uniquement au constructeur.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-seat-cupra/issues).
