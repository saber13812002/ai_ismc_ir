.PHONY: up down logs permissions-sync admin-create db-seed artisan

# COMPOSE_BAKE=false: frontend is a git submodule; Bake cannot see its Dockerfile.
up:
	COMPOSE_BAKE=false docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs -f

permissions-sync:
	docker compose exec backend php artisan permissions:sync

# اجرای دستی سیدرها
db-seed:
	docker compose exec backend php artisan db:seed --force

# مثال: make admin-create EMAIL=admin@example.com PASSWORD=secretpass
admin-create:
	@test -n "$(EMAIL)" || (echo "EMAIL الزامی است. مثال: make admin-create EMAIL=admin@example.com PASSWORD=secretpass" >&2; exit 1)
	docker compose exec backend php artisan admin:create --email="$(EMAIL)" $(if $(NAME),--name="$(NAME)") $(if $(PASSWORD),--password="$(PASSWORD)") $(if $(UPDATE),--update)

artisan:
	docker compose exec backend php artisan $(CMD)
