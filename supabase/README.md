# Supabase Local Development

This directory contains the Supabase configuration for local development.

## Quick Setup

1. **Copy environment variables:**

   ```bash
   cp .env.example .env
   ```

2. **Start Supabase:**

   ```bash
   supabase start
   ```

3. **Get local keys:**

   ```bash
   supabase status
   ```

   Copy the `anon key` and `service_role key` to your `.env` file.

4. **Add your API keys:**
   Fill in the remaining API keys in `.env` (see `.env.example` for guidance).

5. **Restart Supabase** (required after updating .env):
   ```bash
   supabase stop
   supabase start
   ```

## Important Notes

- **Environment Variables**: Local Edge Functions use the `.env` file in this directory, NOT the cloud environment variables.
- **Security**: Never commit real API keys. Use test keys for local development.
- **Database**: Run `supabase db reset` to sync with the latest migrations.

## Automatic Environment Check

When you run `npm run dev`, the development server automatically checks if your Edge Functions environment variables are properly configured. If any critical variables are missing, you'll see detailed instructions on how to fix them.

To skip this check temporarily (for quick testing):

```bash
npm run dev -- --skip-env-check
```

## Troubleshooting

**Edge Functions failing?**

- Check that all required environment variables are set in `.env`
- Ensure Supabase is running: `supabase status`
- Restart after updating environment variables

**Missing API keys?**

- Check the main [DEVELOPER_GUIDE.md](../DEVELOPER_GUIDE.md) for where to get each API key
- Use test/development keys for local work

For more detailed setup instructions, see the main [DEVELOPER_GUIDE.md](../DEVELOPER_GUIDE.md).
