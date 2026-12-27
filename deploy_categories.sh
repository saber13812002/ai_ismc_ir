#!/bin/bash
set -e
cd /home/saber/saberprojects/ai_ismc_ir
echo "== sync =="
git fetch origin 2>&1 | tail -1
git checkout -B main origin/main 2>&1 | tail -1
git log --oneline -1
echo "== build frontend =="
docker compose build frontend 2>&1 | tail -3
docker compose up -d frontend 2>&1 | tail -3
sleep 6
docker compose ps --format "table {{.Name}}\t{{.Service}}\t{{.Status}}"