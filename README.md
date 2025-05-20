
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

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend**: Supabase (PostgreSQL, Authentication, Storage)
- **AI/ML**: OpenAI API integrations
- **Serverless Functions**: Supabase Edge Functions (Deno)
- **Data Processing**: Vector embeddings for knowledge retrieval
- **Analytics**: Segment.com, Google Tag Manager
- **Deployment**: GitHub Actions, Netlify/Vercel

## Getting Started

### Prerequisites

- Node.js (v16+)
- npm or yarn
- Git
- Supabase account
- OpenAI API key

### Installation

1. Clone the repository:
   ```sh
   git clone https://github.com/Hubflo-AI/firmagent.git
   cd firmagent
   ```

2. Install dependencies:
   ```sh
   npm install
   ```

3. Set up environment variables:
   Create a `.env` file in the root directory and add the following variables:

   ```
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   VITE_OPENAI_API_KEY=your_openai_api_key
   ```

4. Start the development server:
   ```sh
   npm run dev
   ```

5. Visit `http://localhost:3000` to view the application.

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
├── .cursor/               # Cursor IDE configuration files
├── public/                # Static assets
├── src/
│   ├── components/        # React components
│   │   ├── agent/         # Agent-related components
│   │   ├── auth/          # Authentication components
│   │   ├── knowledge/     # Knowledge base components
│   │   ├── layout/        # Layout components
│   │   └── ui/            # UI components (shadcn/ui)
│   ├── contexts/          # React contexts
│   ├── hooks/             # Custom React hooks
│   ├── integrations/      # Third-party integrations
│   ├── lib/               # Utility libraries
│   ├── pages/             # Page components
│   ├── services/          # API service modules
│   ├── styles/            # Global styles
│   ├── types/             # TypeScript type definitions
│   ├── App.tsx            # Main application component
│   └── main.tsx           # Application entry point
├── supabase/
│   └── functions/         # Supabase Edge Functions
│       ├── chat-with-agent/
│       └── extract-form-fields/
├── .env                   # Environment variables (not in repo)
├── index.html             # HTML entry point
├── package.json           # Project dependencies
├── tsconfig.json          # TypeScript configuration
└── vite.config.ts         # Vite configuration
```

## Development Workflow

1. Create a new branch for your feature:
   ```sh
   git checkout -b feature/your-feature-name
   ```

2. Make your changes and commit them:
   ```sh
   git add .
   git commit -m "feat: add your feature"
   ```

3. Push to your branch:
   ```sh
   git push origin feature/your-feature-name
   ```

4. Create a pull request on GitHub.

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
