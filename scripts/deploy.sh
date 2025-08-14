#!/bin/bash

echo "🚀 Healthcare Platform Deployment Script"
echo "========================================"

# Configuration
ENVIRONMENT=${1:-production}
BRANCH=${2:-main}

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# Check prerequisites
check_prerequisites() {
    echo "Checking prerequisites..."
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed"
        exit 1
    fi
    print_status "Docker installed"
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed"
        exit 1
    fi
    print_status "Node.js installed"
    
    # Check Git
    if ! command -v git &> /dev/null; then
        print_error "Git is not installed"
        exit 1
    fi
    print_status "Git installed"
}

# Build backend
build_backend() {
    echo ""
    echo "Building backend..."
    cd backend
    
    # Install dependencies
    npm ci --production
    
    # Build Docker image
    docker build -t healthcare-backend:latest .
    
    if [ $? -eq 0 ]; then
        print_status "Backend built successfully"
    else
        print_error "Backend build failed"
        exit 1
    fi
    
    cd ..
}

# Build frontend
build_frontend() {
    echo ""
    echo "Building frontend..."
    cd frontend
    
    # Install dependencies
    npm ci
    
    # Build Next.js application
    npm run build
    
    # Build Docker image
    docker build -t healthcare-frontend:latest .
    
    if [ $? -eq 0 ]; then
        print_status "Frontend built successfully"
    else
        print_error "Frontend build failed"
        exit 1
    fi
    
    cd ..
}

# Run database migrations
run_migrations() {
    echo ""
    echo "Running database migrations..."
    
    docker-compose run --rm backend node database/scripts/migrate.js
    
    if [ $? -eq 0 ]; then
        print_status "Migrations completed"
    else
        print_error "Migrations failed"
        exit 1
    fi
}

# Deploy to production
deploy_production() {
    echo ""
    echo "Deploying to production..."
    
    # Stop existing containers
    docker-compose -f docker-compose.prod.yml down
    
    # Start new containers
    docker-compose -f docker-compose.prod.yml up -d
    
    if [ $? -eq 0 ]; then
        print_status "Deployment successful"
    else
        print_error "Deployment failed"
        exit 1
    fi
}

# Health check
health_check() {
    echo ""
    echo "Running health checks..."
    
    # Wait for services to start
    sleep 10
    
    # Check backend
    if curl -f http://localhost:3001/health > /dev/null 2>&1; then
        print_status "Backend is healthy"
    else
        print_error "Backend health check failed"
    fi
    
    # Check frontend
    if curl -f http://localhost:3000 > /dev/null 2>&1; then
        print_status "Frontend is healthy"
    else
        print_error "Frontend health check failed"
    fi
}

# Main deployment flow
main() {
    echo "Environment: $ENVIRONMENT"
    echo "Branch: $BRANCH"
    echo ""
    
    check_prerequisites
    
    # Pull latest code
    echo ""
    echo "Pulling latest code..."
    git checkout $BRANCH
    git pull origin $BRANCH
    print_status "Code updated"
    
    # Build services
    build_backend
    build_frontend
    
    # Run migrations
    run_migrations
    
    # Deploy
    if [ "$ENVIRONMENT" == "production" ]; then
        deploy_production
    else
        print_warning "Deployment for $ENVIRONMENT not configured"
    fi
    
    # Health check
    health_check
    
    echo ""
    echo "========================================="
    print_status "Deployment completed successfully!"
    echo "========================================="
    echo ""
    echo "Access the application:"
    echo "  Frontend: http://localhost:3000"
    echo "  Backend API: http://localhost:3001"
    echo ""
}

# Run main function
main