# Héberger ICEKEY sur Oracle Cloud Always Free

But : un lien fixe, une base PostgreSQL, et l'app qui tourne 24/7 sans le Mac.
Coût : 0 $, dans les limites Always Free d'Oracle.

Temps : 2 à 3 h si tout va bien. Prévois 4 h avec les imprévus.
Le build de l'image sur la VM prend 20 à 40 min.

Ce guide garde la copie en **lecture seule** (démo). Les données sont celles
du Mac. La barre « Live demo » a été retirée ; le message de lecture seule
n'apparaît qu'au moment d'une modification.

## Ce qu'il faut

- Un compte Oracle Cloud (carte bancaire pour la vérification).
- Un nom gratuit sur DuckDNS : `https://www.duckdns.org`.
- Le dossier `agentsdr` sur le Mac, avec la base `agentsdr-db`.
- La valeur de `INTEGRATION_CREDENTIALS_KEY` depuis `agentsdr/.env.local`.
  Copie-la à la main. Ne la colle pas dans un chat.

Remplace ces valeurs dans les commandes :

| Valeur | Exemple |
| --- | --- |
| `<IP>` | `130.61.12.34` (IP publique de la VM) |
| `<NAME>` | `icekey-nfb` (nom DuckDNS, sans `.duckdns.org`) |
| `<DOMAIN>` | `icekey-nfb.duckdns.org` |
| `<DB_PASSWORD>` | `openssl rand -hex 16` |
| `<DUCKDNS_TOKEN>` | le jeton affiché sur duckdns.org |
| `<EMAIL>` | ton adresse email (pour Let's Encrypt) |

## 1. Créer le compte Oracle

1. Va sur `https://cloud.oracle.com` et crée un compte.
2. Choisis ta **région d'accueil** (home region). Elle ne change plus après.
3. Ajoute une carte. Oracle fait une empreinte temporaire, puis rembourse.
4. Attends la vérification : 10 à 30 min, parfois 1 à 2 jours.

Reste dans les limites Always Free : 2 OCPU et 12 Go de RAM ARM, 50 Go de
disque. N'ajoute aucune ressource payante.

## 2. Créer la VM

Dans la console Oracle :

1. Menu → **Compute** → **Instances** → **Create instance**.
2. Name : `icekey`.
3. Image : **Canonical Ubuntu 24.04**.
4. Shape : **Ampere** → `VM.Standard.A1.Flex`, **2 OCPU**, **12 GB**.
5. Boot volume : **50 GB**.
6. Networking : crée un VCN avec les réglages par défaut.
   Garde **Assign a public IPv4 address** coché.
7. SSH keys : **Generate a key pair** ou **Upload public key**.

Pour une clé locale, sur le Mac :

```sh
ssh-keygen -t ed25519 -f ~/.ssh/icekey -C "icekey"
```

Téléverse `~/.ssh/icekey.pub` dans la console. Garde `~/.ssh/icekey`.
Si tu choisis « Generate a key pair », utilise le fichier téléchargé à la
place de `~/.ssh/icekey` dans les commandes.

8. Clique **Create**. Attends 1 à 2 min.
9. Copie l'**IP publique** de l'instance.

Si Oracle répond « Out of host capacity » : essaie un autre availability
domain, ou réessaie plus tard. C'est fréquent sur ARM.

Connexion :

```sh
ssh -i ~/.ssh/icekey ubuntu@<IP>
```

## 3. Ouvrir les ports 80 et 443

### Console Oracle

Networking → **Virtual Cloud Networks** → ton VCN → **Security Lists** →
**Default Security List** → **Add Ingress Rules** :

- Source `0.0.0.0/0`, protocole TCP, port **80**.
- Source `0.0.0.0/0`, protocole TCP, port **443**.

Le port 22 est déjà ouvert.

### Pare-feu de la VM

Sur la VM :

```sh
sudo DEBIAN_FRONTEND=noninteractive apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y iptables-persistent
sudo iptables -I INPUT -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
```

Vérifie :

```sh
sudo iptables -L INPUT -n --line-numbers
```

Les deux règles ACCEPT doivent être avant la règle REJECT.

## 4. Installer Docker

Toujours sur la VM :

```sh
sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io \
  docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker ubuntu
```

Déconnecte-toi, reconnecte-toi, puis vérifie :

```sh
exit
ssh -i ~/.ssh/icekey ubuntu@<IP>
docker version
```

## 5. Copier le code sur la VM

Sur le Mac, dans le dossier `agentsdr` :

```sh
rsync -av -e "ssh -i ~/.ssh/icekey" \
  --exclude node_modules --exclude .next --exclude .git \
  --exclude backups --exclude .env.local --exclude '*.log' \
  ./ ubuntu@<IP>:/home/ubuntu/icekey/
```

Vérifie sur la VM :

```sh
ls /home/ubuntu/icekey
```

Tu dois voir `Dockerfile`, `package.json`, `src`, `public`.

## 6. Lancer PostgreSQL

Sur la VM :

```sh
docker network create icekey-net 2>/dev/null || true
docker run -d --name icekey-db --restart unless-stopped \
  --network icekey-net \
  -e POSTGRES_USER=agentsdr \
  -e POSTGRES_PASSWORD='<DB_PASSWORD>' \
  -e POSTGRES_DB=agentsdr \
  -v icekey-pgdata:/var/lib/postgresql/data \
  postgres:16-alpine
```

Note bien `<DB_PASSWORD>` : la même valeur va dans `DATABASE_URL` à l'étape 8.

Attends que la base réponde :

```sh
docker exec icekey-db pg_isready -U agentsdr -d agentsdr
```

Résultat attendu : `accepting connections`.

## 7. Copier la base et les données

La base doit être vide avant le premier démarrage de l'app.

Sur le Mac :

```sh
docker exec agentsdr-db pg_dump -U agentsdr -Fc agentsdr > /tmp/agentsdr.dump
scp -i ~/.ssh/icekey /tmp/agentsdr.dump ubuntu@<IP>:/home/ubuntu/
```

Restaure dans la VM. Cette commande envoie le fichier par SSH :

```sh
ssh -i ~/.ssh/icekey ubuntu@<IP> \
  'docker exec -i icekey-db pg_restore -U agentsdr -d agentsdr --no-owner --no-privileges' \
  < /tmp/agentsdr.dump
```

Vérifie les comptes :

```sh
ssh -i ~/.ssh/icekey ubuntu@<IP> \
  "docker exec icekey-db psql -U agentsdr -d agentsdr -tAc \
  'select count(*) from people; select count(*) from crm_records;'"
```

Résultat attendu : `700` et `115`.

Si le restore échoue parce que la base a déjà des tables, supprime le volume
et recommence :

```sh
docker rm -f icekey-db
docker volume rm icekey-pgdata
```

Puis relance l'étape 6 et le restore.

## 8. Configurer et démarrer l'app

Sur la VM, crée le fichier d'environnement :

```sh
nano /home/ubuntu/icekey.env
```

Contenu (remplace les valeurs) :

```sh
DATABASE_URL=postgres://agentsdr:<DB_PASSWORD>@icekey-db:5432/agentsdr
DATABASE_SSL=disable
APP_URL=https://<DOMAIN>
BETTER_AUTH_SECRET=<BETTER_AUTH_SECRET>
INTEGRATION_CREDENTIALS_KEY=<INTEGRATION_CREDENTIALS_KEY>
UNSUBSCRIBE_SECRET=<UNSUBSCRIBE_SECRET>
DEMO_MODE=true
DEMO_CLOCK=false
AGENTSDR_SKIP_DB_SETUP=true
AUTH_SIGNUP=invite-only
PAUSE_EMAIL_OUTBOUND=true
PAUSE_LINKEDIN_OUTBOUND=true
PAUSE_CRM_AUTOSEND=true
```

Utilise le même `<DB_PASSWORD>` qu'à l'étape 6. Si tu en mets un autre, l'app
ne peut pas se connecter à la base.

Génère les deux secrets sur la VM :

```sh
openssl rand -hex 32   # BETTER_AUTH_SECRET
openssl rand -hex 32   # UNSUBSCRIBE_SECRET
```

Copie chaque sortie dans le fichier. `INTEGRATION_CREDENTIALS_KEY` doit être
**identique** au Mac : copie sa valeur depuis `.env.local`. Sinon les
intégrations enregistrées ne se déchiffrent plus.

Protège le fichier :

```sh
chmod 600 /home/ubuntu/icekey.env
```

Construis l'image (20 à 40 min) :

```sh
cd /home/ubuntu/icekey
docker build -t icekey:latest .
```

Démarre l'app :

```sh
docker run -d --name icekey --restart unless-stopped \
  --network icekey-net \
  --env-file /home/ubuntu/icekey.env \
  -p 127.0.0.1:3000:3000 \
  icekey:latest
```

Regarde les logs :

```sh
docker logs -f icekey
```

Tu dois voir `database setup skipped`, puis le serveur qui écoute sur 3000.
Quitte les logs avec Ctrl+C.

## 9. Créer le domaine gratuit

1. Va sur `https://www.duckdns.org` et connecte-toi.
2. Crée un domaine, par exemple `icekey-nfb`.
3. Copie le **token** affiché en haut.

Sur la VM, déclare l'IP publique :

```sh
curl "https://www.duckdns.org/update?domains=<NAME>&token=<DUCKDNS_TOKEN>&ip="
```

Résultat attendu : `OK`.

Vérifie depuis le Mac :

```sh
dig +short <DOMAIN>
```

Tu dois voir l'IP de la VM.

Si DuckDNS refuse, tu peux utiliser `sslip.io` sans compte :
`https://<IP>.sslip.io`. Remplace `<DOMAIN>` par cette adresse partout.

## 10. HTTPS avec Caddy

Sur la VM :

```sh
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
  | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
  | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update
sudo apt install -y caddy
```

Édite le Caddyfile :

```sh
sudo nano /etc/caddy/Caddyfile
```

Remplace tout par :

```sh
{
  email <EMAIL>
}

<DOMAIN> {
  reverse_proxy 127.0.0.1:3000
}
```

Redémarre Caddy :

```sh
sudo systemctl restart caddy
sudo systemctl status caddy
```

Le certificat arrive en quelques secondes. Si Caddy échoue :

```sh
sudo journalctl -u caddy -n 30
```

Vérifie que `<DOMAIN>` résout bien vers `<IP>` et que les ports 80/443 sont
ouverts (étapes 3).

## 11. Vérifier

Depuis le Mac :

```sh
curl -sSL -c /tmp/icekey.cookies -b /tmp/icekey.cookies \
  -o /dev/null -w "%{http_code}\n" https://<DOMAIN>/analytics
```

Résultat attendu : `200`.

Test d'écriture refusée :

```sh
curl -s -o /dev/null -w "%{http_code}\n" \
  -X POST https://<DOMAIN>/api/auth/organization/create
```

Résultat attendu : `403`.

Comptes sur la VM :

```sh
ssh -i ~/.ssh/icekey ubuntu@<IP> \
  "docker exec icekey-db psql -U agentsdr -d agentsdr -tAc \
  'select count(*) from people; select count(*) from crm_records;'"
```

Résultat attendu : `700` et `115`.

Dans le navigateur :

- `https://<DOMAIN>` ouvre Analytics, sans la barre « Live demo ».
- Une modification affiche le message de lecture seule.
- Les données sont celles du Mac.

Logs :

```sh
docker ps
docker logs --tail 50 icekey
```

## 12. Sauvegardes et mises à jour

Sauvegarde de la base vers le Mac :

```sh
ssh -i ~/.ssh/icekey ubuntu@<IP> \
  "docker exec icekey-db pg_dump -U agentsdr -Fc agentsdr" \
  > ~/icekey-$(date +%F).dump
```

Garde aussi `INTEGRATION_CREDENTIALS_KEY` : sans elle, une base restaurée ne
lit plus les intégrations.

Mise à jour du code :

```sh
# Sur le Mac, dans agentsdr
rsync -av -e "ssh -i ~/.ssh/icekey" \
  --exclude node_modules --exclude .next --exclude .git \
  --exclude backups --exclude .env.local --exclude '*.log' \
  ./ ubuntu@<IP>:/home/ubuntu/icekey/

# Sur la VM
cd /home/ubuntu/icekey
docker build -t icekey:latest .
docker rm -f icekey
docker run -d --name icekey --restart unless-stopped \
  --network icekey-net \
  --env-file /home/ubuntu/icekey.env \
  -p 127.0.0.1:3000:3000 \
  icekey:latest
```

Le volume `icekey-pgdata` garde les données.

## 13. Pièges Oracle

- **Capacité ARM** : « Out of host capacity » est fréquent. Réessaie, ou
  change d'availability domain. La région d'accueil ne change plus.
- **Carte refusée** : Oracle peut refuser la carte sans explication. Essaie
  une autre carte.
- **IP qui change** : si tu arrêtes puis redémarres la VM, l'IP publique peut
  changer. Relance la commande DuckDNS de l'étape 9.
- **VM inactive** : Oracle peut reprendre une VM Always Free restée inactive.
  Garde une sauvegarde et recrée la VM si besoin.
- **Ressources payantes** : ne dépasse pas 2 OCPU, 12 Go et 50 Go de disque.
  Sinon Oracle facture.
- **Limite de temps** : ce guide installe une version figée. Un changement de
  schéma demande les scripts de migration du projet, pas seulement un rebuild.

## Aide-mémoire

| Action | Commande |
| --- | --- |
| Voir l'app | `docker ps` |
| Logs de l'app | `docker logs --tail 50 icekey` |
| Redémarrer l'app | `docker restart icekey` |
| Redémarrer la base | `docker restart icekey-db` |
| Statut Caddy | `sudo systemctl status caddy` |
| Test HTTP | `curl -sSL -c /tmp/sk.cookies -b /tmp/sk.cookies -o /dev/null -w "%{http_code}\n" https://<DOMAIN>/analytics` |
