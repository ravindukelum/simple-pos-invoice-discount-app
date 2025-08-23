# Deployment Guide - Simple POS Invoice Discount Application

## Table of Contents
1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Environment Setup](#environment-setup)
4. [Local Development](#local-development)
5. [Production Deployment](#production-deployment)
6. [CI/CD Pipeline](#cicd-pipeline)
7. [Monitoring & Maintenance](#monitoring--maintenance)
8. [Troubleshooting](#troubleshooting)
9. [Security Checklist](#security-checklist)

## Overview

This guide covers the complete deployment process for the Simple POS Invoice Discount Application, from local development setup to production deployment on various platforms.

### Deployment Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Supabase      │    │   CDN/Hosting   │
│   (React/Vite)  │───▶│   Backend       │    │   (Vercel/      │
│                 │    │   (PostgreSQL)  │    │   Netlify)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Prerequisites

### System Requirements

- **Node.js**: Version 18.0.0 or higher
- **npm**: Version 8.0.0 or higher (or yarn/pnpm)
- **Git**: Latest version
- **Modern Browser**: Chrome, Firefox, Safari, or Edge

### Development Tools

- **Code Editor**: VS Code (recommended) with extensions:
  - ES7+ React/Redux/React-Native snippets
  - TypeScript Importer
  - Tailwind CSS IntelliSense
  - Prettier - Code formatter
  - ESLint

### Accounts Required

- **Supabase Account**: For backend services
- **Deployment Platform**: Vercel, Netlify, or similar
- **GitHub Account**: For version control and CI/CD

## Environment Setup

### 1. Clone Repository

```bash
git clone https://github.com/your-username/simple-pos-invoice-discount-app.git
cd simple-pos-invoice-discount-app
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Variables

Create a `.env` file in the project root:

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# Optional: Development settings
VITE_APP_ENV=development
VITE_DEBUG_MODE=true
```

### 4. Supabase Setup

#### Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Click "Start your project"
3. Create a new organization (if needed)
4. Create a new project:
   - **Name**: `simple-pos-app`
   - **Database Password**: Generate strong password
   - **Region**: Choose closest to your users

#### Configure Database

1. Navigate to SQL Editor in Supabase dashboard
2. Copy contents of `fresh-supabase-setup.sql`
3. Paste and execute the SQL script
4. Verify tables are created:
   - `complete_db`
   - `partners`
   - `items`
   - `sales`
   - `invest_txns`
   - `settings`

#### Get API Credentials

1. Go to **Settings** → **API**
2. Copy:
   - **Project URL**
   - **Project API keys** → **anon/public**
3. Update your `.env` file

### 5. Verify Setup

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and verify:
- Application loads without errors
- Authentication works (sign up/sign in)
- Database operations function correctly

## Local Development

### Development Commands

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Type checking
npm run type-check

# Linting
npm run lint

# Format code
npm run format
```

### Development Workflow

1. **Feature Development**:
   ```bash
   git checkout -b feature/new-feature
   # Make changes
   npm run dev  # Test locally
   git add .
   git commit -m "feat: add new feature"
   git push origin feature/new-feature
   ```

2. **Code Quality Checks**:
   ```bash
   npm run lint        # Check for linting errors
   npm run type-check  # TypeScript validation
   npm run build       # Ensure build succeeds
   ```

3. **Testing**:
   ```bash
   # Manual testing checklist:
   # - Authentication flow
   # - CRUD operations
   # - Invoice generation
   # - Data persistence
   # - Responsive design
   ```

### Hot Reload & Development Features

- **Vite HMR**: Instant updates during development
- **TypeScript**: Real-time type checking
- **Tailwind CSS**: Live style updates
- **React DevTools**: Component debugging

## Production Deployment

### Option 1: Vercel Deployment (Recommended)

#### Prerequisites
- Vercel account
- GitHub repository

#### Steps

1. **Connect Repository**:
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository

2. **Configure Build Settings**:
   ```
   Framework Preset: Vite
   Build Command: npm run build
   Output Directory: dist
   Install Command: npm install
   ```

3. **Environment Variables**:
   - Add `VITE_SUPABASE_URL`
   - Add `VITE_SUPABASE_ANON_KEY`

4. **Deploy**:
   - Click "Deploy"
   - Wait for build completion
   - Access your live application

#### Vercel Configuration File

Create `vercel.json`:

```json
{
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "installCommand": "npm install",
  "devCommand": "npm run dev",
  "env": {
    "VITE_SUPABASE_URL": "@supabase-url",
    "VITE_SUPABASE_ANON_KEY": "@supabase-anon-key"
  },
  "functions": {
    "app/**/*": {
      "runtime": "nodejs18.x"
    }
  },
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

### Option 2: Netlify Deployment

#### Steps

1. **Connect Repository**:
   - Go to [netlify.com](https://netlify.com)
   - Click "New site from Git"
   - Connect GitHub and select repository

2. **Build Settings**:
   ```
   Build command: npm run build
   Publish directory: dist
   ```

3. **Environment Variables**:
   - Go to Site settings → Environment variables
   - Add `VITE_SUPABASE_URL`
   - Add `VITE_SUPABASE_ANON_KEY`

4. **Deploy**:
   - Click "Deploy site"
   - Monitor build logs
   - Access deployed application

#### Netlify Configuration File

Create `netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "18"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-XSS-Protection = "1; mode=block"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
```

### Option 3: GitHub Pages Deployment

#### Prerequisites
- GitHub repository
- GitHub Actions enabled

#### Steps

1. **Install gh-pages**:
   ```bash
   npm install --save-dev gh-pages
   ```

2. **Update package.json**:
   ```json
   {
     "homepage": "https://your-username.github.io/simple-pos-invoice-discount-app",
     "scripts": {
       "predeploy": "npm run build",
       "deploy": "gh-pages -d dist"
     }
   }
   ```

3. **Deploy**:
   ```bash
   npm run deploy
   ```

4. **Configure GitHub Pages**:
   - Go to repository Settings → Pages
   - Source: Deploy from a branch
   - Branch: gh-pages

### Option 4: Docker Deployment

#### Dockerfile

Create `Dockerfile`:

```dockerfile
# Build stage
FROM node:18-alpine as build

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --only=production

# Copy source code
COPY . .

# Build application
RUN npm run build

# Production stage
FROM nginx:alpine

# Copy built application
COPY --from=build /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

#### nginx.conf

```nginx
events {
    worker_connections 1024;
}

http {
    include       /etc/nginx/mime.types;
    default_type  application/octet-stream;
    
    server {
        listen 80;
        server_name localhost;
        
        location / {
            root /usr/share/nginx/html;
            index index.html index.htm;
            try_files $uri $uri/ /index.html;
        }
        
        # Security headers
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-XSS-Protection "1; mode=block" always;
        add_header X-Content-Type-Options "nosniff" always;
    }
}
```

#### Build and Run

```bash
# Build image
docker build -t simple-pos-app .

# Run container
docker run -p 80:80 simple-pos-app
```

## CI/CD Pipeline

### GitHub Actions Workflow

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Type check
      run: npm run type-check
    
    - name: Lint
      run: npm run lint
    
    - name: Build
      run: npm run build
      env:
        VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
        VITE_SUPABASE_ANON_KEY: ${{ secrets.VITE_SUPABASE_ANON_KEY }}

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Build
      run: npm run build
      env:
        VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
        VITE_SUPABASE_ANON_KEY: ${{ secrets.VITE_SUPABASE_ANON_KEY }}
    
    - name: Deploy to Vercel
      uses: amondnet/vercel-action@v20
      with:
        vercel-token: ${{ secrets.VERCEL_TOKEN }}
        vercel-org-id: ${{ secrets.ORG_ID }}
        vercel-project-id: ${{ secrets.PROJECT_ID }}
        vercel-args: '--prod'
```

### Environment Secrets

Add these secrets to your GitHub repository:

1. Go to repository Settings → Secrets and variables → Actions
2. Add the following secrets:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VERCEL_TOKEN` (if using Vercel)
   - `ORG_ID` (if using Vercel)
   - `PROJECT_ID` (if using Vercel)

## Monitoring & Maintenance

### Performance Monitoring

#### Supabase Dashboard
- Monitor database performance
- Track API usage
- Review authentication metrics
- Check storage usage

#### Application Monitoring

```typescript
// Add to main.tsx for error tracking
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error);
  // Send to monitoring service
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  // Send to monitoring service
});
```

### Health Checks

Create `public/health.json`:

```json
{
  "status": "healthy",
  "timestamp": "2025-01-01T00:00:00Z",
  "version": "1.0.0"
}
```

### Backup Strategy

#### Database Backups
- **Supabase**: Automatic daily backups (Pro plan)
- **Manual Backup**: Export data via SQL

```sql
-- Export complete database
COPY (SELECT * FROM complete_db) TO '/tmp/complete_db_backup.csv' WITH CSV HEADER;
```

#### Code Backups
- **Git Repository**: Primary backup
- **Multiple Remotes**: GitHub + GitLab/Bitbucket

### Update Strategy

1. **Dependencies**:
   ```bash
   npm audit                    # Check vulnerabilities
   npm update                   # Update packages
   npm outdated                 # Check outdated packages
   ```

2. **Security Updates**:
   - Monitor GitHub security alerts
   - Update dependencies regularly
   - Review Supabase security updates

3. **Feature Updates**:
   - Use feature flags for gradual rollouts
   - Test in staging environment
   - Monitor post-deployment metrics

## Troubleshooting

### Common Issues

#### Build Failures

**Issue**: TypeScript errors during build
```bash
Error: Type 'string | undefined' is not assignable to type 'string'
```

**Solution**:
```typescript
// Add proper type guards
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
if (!supabaseUrl) {
  throw new Error('Missing VITE_SUPABASE_URL environment variable');
}
```

**Issue**: Environment variables not found
```bash
Error: Missing environment variables
```

**Solution**:
- Verify `.env` file exists
- Check variable names (must start with `VITE_`)
- Restart development server

#### Deployment Issues

**Issue**: 404 errors on page refresh

**Solution**: Configure SPA routing
```javascript
// For Netlify: _redirects file
/*    /index.html   200

// For Vercel: vercel.json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

**Issue**: Supabase connection errors

**Solution**:
1. Verify environment variables
2. Check Supabase project status
3. Validate API keys
4. Review network connectivity

#### Performance Issues

**Issue**: Slow initial load

**Solutions**:
- Enable code splitting
- Optimize bundle size
- Use lazy loading
- Implement service worker

```typescript
// Lazy load components
const AddSaleModal = lazy(() => import('./components/AddSaleModal'));
```

### Debug Mode

Enable debug mode in development:

```typescript
// Add to App.tsx
if (import.meta.env.VITE_DEBUG_MODE === 'true') {
  console.log('Debug mode enabled');
  // Add debug utilities
}
```

### Log Analysis

#### Browser Console
- Check for JavaScript errors
- Monitor network requests
- Review performance metrics

#### Supabase Logs
- Database query performance
- Authentication events
- API request logs

## Security Checklist

### Pre-Deployment Security

- [ ] Environment variables secured
- [ ] No secrets in code repository
- [ ] HTTPS enabled
- [ ] Content Security Policy configured
- [ ] Row Level Security enabled
- [ ] Input validation implemented
- [ ] XSS protection enabled
- [ ] CSRF protection in place

### Post-Deployment Security

- [ ] Monitor authentication logs
- [ ] Review access patterns
- [ ] Update dependencies regularly
- [ ] Backup data regularly
- [ ] Monitor for vulnerabilities
- [ ] Implement rate limiting
- [ ] Review user permissions

### Security Headers

```javascript
// Add to deployment configuration
const securityHeaders = {
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';"
};
```

---

## Quick Reference

### Essential Commands

```bash
# Development
npm run dev              # Start development server
npm run build            # Build for production
npm run preview          # Preview production build

# Quality Assurance
npm run lint             # Check code quality
npm run type-check       # TypeScript validation
npm run format           # Format code

# Deployment
npm run deploy           # Deploy to GitHub Pages
git push origin main     # Trigger CI/CD pipeline
```

### Important URLs

- **Development**: http://localhost:5173
- **Supabase Dashboard**: https://app.supabase.com
- **Vercel Dashboard**: https://vercel.com/dashboard
- **GitHub Repository**: https://github.com/your-username/repo-name

### Support Resources

- **Vite Documentation**: https://vitejs.dev/guide/
- **React Documentation**: https://react.dev/
- **Supabase Documentation**: https://supabase.com/docs
- **Tailwind CSS**: https://tailwindcss.com/docs
- **TypeScript**: https://www.typescriptlang.org/docs/

---

**Document Version**: 1.0  
**Last Updated**: January 2025  
**Maintained By**: Development Team

For additional support or questions, please refer to the project documentation or contact the development team.