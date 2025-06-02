# Netlify CLI Guide for Firmagent

## 🚀 Quick Setup

The project is already connected to Netlify! You can use the following commands to manage your deployment:

### Essential Commands

```bash
# Deploy preview (for testing)
npm run netlify:deploy

# Deploy to production
npm run netlify:deploy:prod

# Check deployment status
npm run netlify:status

# Open Netlify dashboard
npm run netlify:open
```

## 🔧 Environment Variable Management

### View Environment Variables

```bash
# List all environment variables
npm run netlify:env:list

# List production environment variables only
npm run netlify:env:prod

# View production environment variables with values
npm run netlify:env verify
```

### Update Environment Variables

Use the built-in environment manager:

```bash
# Interactive environment manager
npm run netlify:env

# Set production Supabase environment variables
npm run netlify:env set-supabase-prod

# Set development Supabase environment variables (for dev context)
npm run netlify:env set-supabase-local
```

### Manual Environment Variable Commands

```bash
# Set a specific environment variable for production
npx netlify env:set VARIABLE_NAME "value" --context=production

# Set a variable for all contexts
npx netlify env:set VARIABLE_NAME "value"

# Get a specific variable
npx netlify env:get VARIABLE_NAME

# Delete a variable
npx netlify env:unset VARIABLE_NAME
```

## 🌍 Current Production Environment

Your project is deployed at: **https://app.hubflo.ai**

### Production Environment Variables:

- `VITE_SUPABASE_URL`: `https://gvaimfxjrywshlnkxrbi.supabase.co`
- `VITE_SUPABASE_ANON_KEY`: [Production anonymous key]
- `VITE_STRIPE_SECRET_KEY`: [Stripe test key]
- `VITE_STRIPE_WEBHOOK_SECRET`: [Stripe webhook secret]
- `NODE_VERSION`: `18`

## 🔍 Troubleshooting

### Common Issues

1. **Local URLs in Production Build**

   - **Cause**: `.env.local` taking precedence over production environment variables
   - **Solution**: Ensure `NODE_ENV=production` is set in build commands (already configured in `netlify.toml`)

2. **Environment Variables Not Loading**

   - **Cause**: Context-specific variables not set
   - **Solution**: Use `--context=production` when setting variables

3. **Build Failures**
   - **Cause**: Missing environment variables
   - **Solution**: Check all required variables are set for the production context

### Verification Steps

1. **Check Environment Configuration**

   ```bash
   npm run netlify:env verify
   ```

2. **Test Local Production Build**

   ```bash
   NODE_ENV=production npm run build
   # Check dist/ folder for correct URLs
   grep -r "gvaimfxjrywshlnkxrbi.supabase.co" dist/
   ```

3. **Deploy Preview for Testing**
   ```bash
   npm run netlify:deploy
   # Test the preview URL before deploying to production
   ```

## 📁 Deployment Configuration

### Build Settings (netlify.toml)

```toml
[build]
  command = "NODE_ENV=production npm run build"
  publish = "dist"

[context.production]
  command = "NODE_ENV=production npm run build"

[context.branch-deploy]
  command = "NODE_ENV=development npm run build:dev"
```

### What Happens During Build:

1. Environment variables are loaded based on context (production/development)
2. Vite builds the application with the correct environment variables
3. Static files are generated in the `dist/` directory
4. Files are deployed to Netlify's CDN

## 🔄 Deployment Workflow

### Development to Production

1. **Develop Locally**

   ```bash
   npm run dev  # Uses local Supabase
   ```

2. **Test Production Build Locally**

   ```bash
   NODE_ENV=production npm run build
   npm run preview
   ```

3. **Deploy Preview**

   ```bash
   npm run netlify:deploy
   ```

4. **Deploy to Production**
   ```bash
   npm run netlify:deploy:prod
   ```

### Environment Contexts

- **Production**: `https://app.hubflo.ai` - Uses production Supabase
- **Branch Deploys**: Auto-deploys from feature branches - Uses development config
- **Deploy Previews**: Manual deploy previews - Uses production config

## 🛠 Advanced Usage

### Custom Deploy with Specific Environment

```bash
# Deploy with custom message
npx netlify deploy --prod --message "Deploy v2.1.0 with new features"

# Deploy specific directory
npx netlify deploy --dir=./dist --prod

# Deploy with functions
npx netlify deploy --prod --functions=./netlify/functions
```

### Function Management

```bash
# List functions
npx netlify functions:list

# Invoke function locally
npx netlify functions:invoke FUNCTION_NAME

# View function logs
npx netlify functions:log FUNCTION_NAME
```

### Site Management

```bash
# View site info
npx netlify sites:list

# Link to different site
npx netlify unlink
npx netlify link

# Open admin panel
npx netlify open:admin
```

## 📊 Monitoring and Logs

### View Deployment Logs

```bash
# Recent deployments
npx netlify deploy:list

# Specific deploy logs
npx netlify logs:deploy DEPLOY_ID
```

### Analytics

```bash
# View site analytics
npx netlify analytics

# View build minutes usage
npx netlify build:list
```

## 🔐 Security Notes

1. **Environment Variables**: Always use the `--context=production` flag when setting sensitive production variables
2. **API Keys**: Never commit API keys to the repository - always use Netlify environment variables
3. **Build Logs**: Be aware that build logs may expose environment variable names (but not values)

## 📞 Support

- **Netlify Documentation**: [docs.netlify.com](https://docs.netlify.com)
- **CLI Reference**: [cli.netlify.com](https://cli.netlify.com)
- **Project Issues**: Check the repository issues page for project-specific problems
