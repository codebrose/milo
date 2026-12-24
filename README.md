# Milo

## Run
1. `cp .env.example .env` and edit it. Leave MITHENGA_API_BASE_URL empty for a dry run (replies go to the logs).
2. Make Ollama reachable from Docker (OLLAMA_HOST), without exposing port 11434 publicly.
3. `docker compose up -d --build && docker compose logs -f`

## Test without WhatsApp
    curl -X POST localhost:3000/webhook -H 'x-webhook-secret: YOUR_SECRET' \
      -d '{"id":"1","from":"265XXXXXXXXX","text":"Remind me tomorrow at 9 to call the bank"}'
Use a new id for each message.

## Seeding contacts
Copy contacts.example.json to contacts.json, fill it with {"name","number"} pairs, then:
    node scripts/seed-contacts.mjs contacts.json
Names must be single words; numbers are international digits. Re-running replaces matching rows instead of duplicating. Under Docker:
    docker compose cp contacts.json milo:/tmp/contacts.json
    docker compose exec milo node scripts/seed-contacts.mjs /tmp/contacts.json

## Commands
/tasks, /memories, /forget N, /pause, /resume
/contacts
/contact add NAME NUMBER (single-word name, digits only)
/contact del NAME
/send NAME message...

## Before going live
- Finalize src/mithenga.js against Mithenga's webhook "Test" delivery: map the real inbound JSON fields in parse(), and implement the documented signature check in verify() (replace the shared-secret stopgap). Confirm the outbound body fields ({to, text}) against the send endpoint's response.
- Put an HTTPS reverse proxy in front.
- Back up the milo_data volume.
