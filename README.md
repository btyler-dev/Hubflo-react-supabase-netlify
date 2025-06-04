#Hubflo Agents

<div align="center">
  <img src="https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/public_images/success%20team.png" alt="FirmAgent Logo" width="200"/>
  <p><strong>AI Agents for Modern Firms</strong></p>
</div>

## Overview

FirmAgent is a powerful SaaS platform that allows companies to build, deploy, and manage custom AI agents that handle client interactions 24/7. These agents can manage client intake, onboarding, support, and offboarding processes with minimal human intervention.

Our platform enables firms to create white-labeled AI agents that are trained on their specific data, answer questions instantly, and are live within minutes of setup.

## Features

- **Custom AI Agent Creation**: Build specialized agents from templates or from scratch
- **Knowledge Base Management**: Train your agents with company-specific information
- **White-Label Chat Interface**: Fully customizable and embeddable on your website
- **Client Conversation Inbox**: Track and manage all client interactions
- **Form Field Extraction**: Automatically extract structured data from conversations
- **Template Library**: Ready-to-use agent templates for different industries
- **Analytics & Tracking**: Monitor agent performance and client engagement
- **Multi-Channel Support**: Deploy agents across web, mobile, and API interfaces
- **Organization Management**: Team collaboration features for agent maintenance
- **Integrated Payments & Billing**: Stripe-powered subscriptions, payment links, and invoice management

## Payment Workflow

FirmAgent uses Stripe to manage subscriptions, one-time payments, and invoices. Organizations can:
- Subscribe to plans or manage billing via the in-app billing portal
- Send payment links to clients for secure checkout
- Automatically generate and manage invoices
- Update payment methods and view billing history

All payment operations are handled securely via Supabase Edge Functions and Stripe.

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend**: Supabase (PostgreSQL, Authentication, Storage)
- **AI/ML**: OpenAI API integrations
- **Serverless Functions**: Supabase Edge Functions (Deno)
- **Data Processing**: Vector embeddings for knowledge retrieval
- **Analytics**: Segment.com, Google Tag Manager
- **Deployment**: GitHub Actions, Netlify/Vercel
- **Payments**: Stripe (subscriptions, payment links, invoices)

## Getting Started

### Prerequisites

- Node.js (v16+)
- npm or yarn
- Git
- Supabase account
- OpenAI API key

### Quick Setup

1. Clone the repository:

   ```sh
   git clone https://github.com/Hubflo-AI/firmagent.git
   cd firmagent
   ```

2. **One-command setup** (recommended):

   ```sh
   npm run dev:setup:complete
   ```

   This will:

   - Install dependencies
   - Set up environment variables
   - Start local Supabase
   - Apply migrations
   - Seed database
   - Launch development server

3. **Complete Database Setup** (for new developers or if having database issues):

   ```sh
   npm install                    # Install dependencies
   npm run db:setup:dev          # Complete database setup with all triggers/functions
   npm run dev                   # Start development server
   ```

   This ensures your local database has ALL triggers and functions from the remote database.

4. **Manual setup** (if you prefer step-by-step):

   ```sh
   npm install                    # Install dependencies
   npm run env:setup             # Interactive environment setup
   npm run db:setup              # Database setup and sync
   npm run dev                   # Start development server
   ```

5. Visit `http://localhost:5173` to view the application.

### Environment Setup

For manual environment configuration, create `.env.local`:

```env
# Local Supabase Configuration
VITE_SUPABASE_URL="http://127.0.0.1:54321"
VITE_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:54322/postgres"
SUPABASE_DB_PASSWORD="Y6cYLv67uvt!yFw"

# Stripe Payment Configuration
STRIPE_SECRET_KEY="your-stripe-secret-key"
STRIPE_WEBHOOK_SECRET="your-stripe-webhook-secret"
VITE_STRIPE_PUBLISHABLE_KEY="your-stripe-publishable-key"

# Development URLs
VITE_API_URL="http://127.0.0.1:54321"
VITE_APP_URL="http://localhost:5173"

# Optional: External services
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_SECRET="your-google-secret"
VITE_RESEND_API_KEY="your-resend-key"
```

### Supabase Edge Functions

To develop and deploy Supabase Edge Functions:

1. Install Supabase CLI:

   ```sh
   npm install -g supabase
   ```

2. Link your project:

   ```sh
   supabase link --project-ref your-project-ref
   ```

3. Deploy a function:
   ```sh
   supabase functions deploy function-name
   ```

## Project Structure

```
firmagent/
├── .cursor/               # Cursor IDE configuration and memory files
│   └── memory/            # Implementation documentation and context
├── docs/                  # Project documentation
├── public/                # Static assets and uploads
├── scripts/               # Development and deployment scripts
│   ├── local-db-manager.js      # Local database lifecycle management
│   ├── sync-remote-to-local.js  # Remote schema synchronization
│   ├── dev-with-db.cjs          # Enhanced development startup
│   ├── setup-env.js             # Environment configuration helper
│   ├── seed-local-db.js         # Database seeding utilities
│   └── [other utilities]        # Additional development tools
├── src/
│   ├── components/        # React components
│   │   ├── agent/         # Agent creation and management
│   │   ├── auth/          # Authentication components
│   │   ├── inbox/         # Conversation management
│   │   ├── knowledge/     # Knowledge base management
│   │   ├── layout/        # Layout and navigation
│   │   ├── onboarding/    # User onboarding flow
│   │   ├── settings/      # User and organization settings
│   │   ├── pricing/       # Payment and subscription UI
│   │   └── ui/            # Reusable UI components (shadcn/ui)
│   ├── contexts/          # React contexts for state management
│   ├── hooks/             # Custom React hooks
│   │   ├── agent/         # Agent-specific hooks
│   │   ├── auth/          # Authentication hooks
│   │   ├── chat/          # Chat functionality hooks
│   │   └── knowledge/     # Knowledge base hooks
│   ├── integrations/      # Third-party service integrations (Stripe, etc.)
│   ├── lib/               # Utility libraries and helpers
│   ├── pages/             # Page components and routing
│   ├── services/          # API service modules (abstracted, includes payment logic)
│   ├── types/             # TypeScript type definitions
│   ├── utils/             # General utility functions
│   ├── App.tsx            # Main application component
│   └── main.tsx           # Application entry point
├── supabase/
│   ├── functions/         # Supabase Edge Functions
│   │   ├── create-stripe-checkout/   # Stripe Checkout session creation
│   │   ├── create-stripe-customer/   # Stripe customer management
│   │   ├── create-billing-portal/    # Stripe billing portal links
│   │   ├── stripe-webhook/           # Stripe webhook event processing
│   │   └── [other functions]    # Additional serverless functions
│   └── migrations/        # Database migration files
├── .env.local             # Local development environment
├── .env.local.example     # Environment template
├── QUICK_START_GUIDE.md   # Quick setup instructions
├── package.json           # Dependencies and scripts
├── tsconfig.json          # TypeScript configuration
└── vite.config.ts         # Vite build configuration
```

## Available Scripts

### Development

- `npm run dev` - Start development server with database checks
- `npm run dev:quick` - Start Vite only (skip database checks)
- `npm run build` - Build for production
- `npm run preview` - Preview production build

### Database Management

- `npm run db:check` - Quick health check of local setup
- `npm run db:setup` - Complete database setup and sync
- `npm run db:sync:smart` - **Smart sync (only updates if needed - FAST!)**
- `npm run db:setup:dev` - **Complete setup with all remote triggers/functions**
- `npm run db:reset` - Reset local database
- `npm run db:start` / `npm run db:stop` - Manage Supabase services
- `npm run db:sync` - Interactive sync with remote schema
- `npm run db:sync:quick` - Automated sync (no prompts)
- `npm run db:types` - Generate TypeScript types

### Environment & Setup

- `npm run env:setup` - Interactive environment setup
- `npm run dev:check` - Check development environment
- `npm run dev:setup:complete` - Complete fresh setup
- `npm run dev:setup:quick` - Quick setup (skip seeding)

### Database Seeding

- `npm run db:seed` - Seed with remote data
- `npm run db:seed:dry` - Preview seeding
- `npm run db:seed:tables` - List available tables

### Code Quality

- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier
- `npm run format:check` - Check code formatting

## Development Workflow

1. **Set up your environment:**

   ```sh
   npm run dev:setup:complete  # One-time setup
   ```

2. **Daily development:**

   ```sh
   npm run dev                 # Start with all checks
   ```

3. **When remote schema changes:**

   ```sh
   npm run db:sync            # Sync with remote
   ```

4. **Create feature branch:**

   ```sh
   git checkout -b feature/your-feature-name
   ```

5. **Make changes and commit:**

   ```sh
   git add .
   git commit -m "feat: add your feature"
   ```

6. **Push and create PR:**
   ```sh
   git push origin feature/your-feature-name
   ```

## Deployment

The project can be deployed to various platforms:

- **Netlify/Vercel**: Connect to your GitHub repository for automatic deployments
- **Self-hosted**: Build with `npm run build` and deploy the `dist` directory
- **Docker**: Use the provided Dockerfile for containerized deployments

## Contributing

We welcome contributions to FirmAgent! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

Proprietary - © 2024 Hubflo. All rights reserved.

## Contact

- Website: [hubflo.com](https://www.hubflo.com)
- Email: [contact@hubflo.com](mailto:contact@hubflo.com)
