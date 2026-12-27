#!/bin/bash
set -e
cd /home/saber/saberprojects/ai_ismc_ir
git fetch origin 2>&1 | tail -1
git checkout -B main origin/main 2>&1 | tail -1
git log --oneline -1
echo "== build site =="
docker compose build site 2>&1 | tail -3
docker compose up -d site 2>&1 | tail -3
sleep 8
docker compose ps --format "table {{.Name}}\t{{.Service}}\t{{.Status}}"
echo "== HTTP =="
for p in / /articles /services; do
  echo "$p -> $(curl -s -o /dev/null -w "%{http_code}" -H 'Host: ai.ismc.ir' http://localhost$p)"
done