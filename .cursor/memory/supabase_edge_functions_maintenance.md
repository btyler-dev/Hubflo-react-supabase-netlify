# Supabase Edge Functions Maintenance

**Created:** 2025-05-19
**Last Updated:** 2025-05-19

## Overview

This document outlines the process for maintaining Supabase Edge Functions, including how to handle backup files and how to properly delete unused functions from both the local codebase and the Supabase project.

## Implementation Details

### Backup File Handling

Edge Function implementations often include backup files (e.g., `index.ts.bak`, `index.ts.bak2`, `index.ts.backup.1746987174`) which serve as snapshots of the code at different points in time. These files are useful during development but should be cleaned up before deployment.

- Backup files follow patterns like:

  - Manual backups: `.bak`, `.bak2`
  - Timestamped backups: `.backup.[timestamp]`

- Each function folder should only contain the active implementation (`index.ts`) and its configuration (`config.toml`).

### Deleting Functions

When removing Supabase Edge Functions, a two-step process is required:

1. **Local deletion**: Remove the function folder/files from the local codebase
2. **Remote deletion**: Use the Supabase CLI to delete the function from the Supabase project

Without the second step, Supabase will continue trying to deploy the function even after local deletion, leading to errors like:

```
Bundling Function: [function-name]
Error: entrypoint path does not exist (supabase/functions/[function-name]/index.ts)
```

## Key Decision Points

- **Backup Management Decision**: Keep only the active implementation files and delete backup snapshots to maintain clean code and prevent confusion.
- **Function Deletion Process**: When deleting a function, always use the Supabase CLI `functions delete` command rather than relying only on local file deletion.
- **Deployment Strategy**: Use function-specific deployment commands when working with a subset of functions to avoid errors with deleted functions.

## Code Patterns

```bash
# List all deployed functions
npx supabase functions list

# Delete a specific function
npx supabase functions delete [function-name]

# Deploy a specific function (avoids errors with deleted functions)
npx supabase functions deploy [function-name]

# Deploy all functions (only use after cleaning up deleted functions)
npx supabase functions deploy
```

## Considerations for Future Development

- Consider implementing an automated cleanup script to identify and remove backup files before deployment
- Maintain a record of Edge Function changes in a changelog or version control system
- When modifying critical functions, create dated backups but ensure they are removed before final deployment
- Establish a clear process for function deprecation that includes both local and remote deletion steps
- Consider upgrading to the latest Supabase CLI version regularly (as noted in CLI output)

## Optimization & Refactor Guidelines (2025-05-19)

When an Edge Function grows beyond ~300 lines or starts mixing unrelated concerns, follow this playbook to refactor and optimise it while preserving deployability:

1. **Identify Concerns**  
   • Group logic into discrete concerns: _HTTP plumbing_, _context gathering_, _external API calls_, _response shaping_, _post-processing_.  
   • Log the planned concerns in the PR description so reviewers can cross-check.

2. **Create a `lib/` sub-directory**  
   Every helper module must live under `supabase/functions/<fn>/lib/`. This keeps Deno's module graph self-contained and avoids tricky relative imports.

3. **Export Pure Helpers**  
   • Prefer stateless functions that receive all inputs explicitly.  
   • Keep side-effects (fetch, env, console) in thin wrappers so they can be mocked or swapped.

4. **Add `deno.json` (or import_map)**  
   Use local path aliases for cleaner imports:

   ```jsonc
   // supabase/functions/<fn>/deno.json
   {
     "imports": {
       "@/": "./lib/",
     },
   }
   ```

   Supabase CLI bundles this automatically.

5. **Size Targets**  
   • Entry file (`index.ts`) ≤ 150 LOC after refactor.  
   • Each helper ≤ 200 LOC. Split further if you hit that ceiling.

6. **Logging Standard**  
   • Centralise `console.log` in `lib/logger.ts`.  
   • Prefix messages with `[FN:<name>]` and optional tags `[RAG]`, `[DB]`, etc.  
   • Add a `DEBUG` env flag so noisy logs can be disabled in prod.

7. **Performance Checks**  
   • Watch bundle size in CLI output – keep < 2 MB.  
   • Use `Deno.metrics()` locally to ensure memory < 128 MB.  
   • Move large JSON constants to `.json` files and import them.

8. **Memory Documentation**  
   After merging, update or create the corresponding memory file per the `003_MemoryMaintenance` rule (`edge_function_<fn>_maintenance.md`). Document:  
   • Concern boundaries you introduced  
   • New env vars or external services  
   • Any constraints or follow-up TODOs.

9. **Deployment Checklist**
   ```bash
   supabase functions serve --import-map ./deno.json   # local smoke test
   supabase functions deploy <fn> --project-ref $PROJECT  # prod deploy
   ```
   Confirm CloudWatch/metrics for cold-start time & invocation counts.

> _Tip_: If you need to share code across multiple functions, duplicate the helper temporarily and plan a separate task to move it into a shared Deno module; avoid cross-function imports that break isolation.
