.PHONY: help build up down logs clean dev dev-down restart

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}'

build: ## Build production Docker images
	docker compose build

up: ## Start production services
	docker compose up -d

down: ## Stop production services
	docker compose down

logs: ## View production logs
	docker compose logs -f

clean: ## Remove all containers, images, and volumes
	docker compose down -v
	docker image prune -f

dev: ## Start development services with hot reload
	docker compose -f docker-compose.dev.yml up --build

dev-down: ## Stop development services
	docker compose -f docker-compose.dev.yml down

restart: ## Restart production services
	docker compose restart

rebuild: ## Rebuild and restart production services
	docker compose down
	docker compose up --build -d
