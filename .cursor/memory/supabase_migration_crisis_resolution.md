# Supabase Migration Crisis Resolution Plan

**Created:** 2025-01-27
**Last Updated:** 2025-01-27

## Crisis Overview

Our Supabase project has critical migration and branching issues preventing production deployment. The problems include duplicate migrations, inconsistent naming conventions, missing base schema, and potential race conditions.

## Identified Critical Issues

### 1. Duplicate Migration Files

- `20240618000000_create_vector_store_mappings.sql` (48 lines, complete)
- `20240618_create_vector_store_mappings.sql` (11 lines, incomplete)
- `20240806_alter_allow_web_search_type.sql` vs `20240810_alter_allow_web_search_type.sql`

### 2. Inconsistent Naming Conventions

```
❌ PROBLEMATIC FORMATS:
- 20240531_rules_migration_to_agents.sql.applied (has .applied suffix)
- 20250118_convert_to_industries.sql (YYYYMMDD format)
- 20250518110909_add-missing-pre-session-fields-column.sql (YYYYMMDDHHMMSS format)
- 20240618_create_vector_store_mappings.sql (YYYYMMDD format)
```

### 3. Migration State Confusion

- Some files have `.applied` suffix indicating manual intervention
- No clear migration state tracking
- Potential for migrations to run out of order

### 4. Missing Base Schema

- No initial schema file defining core table structures
- All migrations are incremental changes
- Difficult to set up fresh environments

## Resolution Strategy

### Phase 1: Immediate Crisis Resolution (Priority 1)

#### Step 1.1: Clean Up Duplicate Migrations

```bash
# Remove the incomplete duplicate
rm supabase/migrations/20240618_create_vector_store_mappings.sql

# Remove the later duplicate of allow_web_search
rm supabase/migrations/20240810_alter_allow_web_search_type.sql
```

#### Step 1.2: Standardize Migration Naming

```bash
# Rename files to consistent YYYYMMDDHHMMSS format
mv 20240531_rules_migration_to_agents.sql.applied 20240531000000_rules_migration_to_agents.sql
mv 20250118_convert_to_industries.sql 20250118000000_convert_to_industries.sql
mv 20240614_add_allow_web_search_to_agents.sql 20240614000000_add_allow_web_search_to_agents.sql
# Continue for all inconsistent files...
```

#### Step 1.3: Create Migration Validation Script

Create `scripts/validate-migrations.js` to prevent future issues.

### Phase 2: Establish Migration Management (Priority 2)

#### Step 2.1: Create Master Schema File

Create `supabase/migrations/00000000000000_initial_schema.sql` with complete base schema.

#### Step 2.2: Implement Migration Management Scripts

- `scripts/migrate.sh` - Comprehensive migration runner
- `scripts/reset-db.sh` - Safe database reset for development
- `scripts/validate-migrations.js` - Pre-commit validation

#### Step 2.3: Update Package.json Scripts

```json
{
  "scripts": {
    "db:validate": "node scripts/validate-migrations.js",
    "db:reset": "supabase db reset",
    "db:migrate": "./scripts/migrate.sh",
    "db:types": "supabase gen types typescript --local > src/types/database.types.ts",
    "db:setup": "npm run db:validate && npm run db:migrate"
  }
}
```

### Phase 3: Branching Strategy Implementation (Priority 3)

#### Step 3.1: Establish Branch Workflow

- `main` branch: Production-ready code
- `develop` branch: Integration branch for features
- `feature/*` branches: Individual feature development
- `migration/*` branches: Database schema changes

#### Step 3.2: Migration Testing Protocol

1. Create migration in feature branch
2. Test on local Supabase instance
3. Validate with `npm run db:validate`
4. Test on staging branch
5. Merge to develop after approval
6. Deploy to production only after staging validation

### Phase 4: Production Deployment Preparation (Priority 4)

#### Step 4.1: Staging Environment Setup

- Create staging Supabase project
- Test complete migration sequence
- Validate all Edge Functions
- Test with production-like data

#### Step 4.2: Production Migration Plan

1. Backup current production database
2. Run migration validation
3. Apply migrations in maintenance window
4. Validate all services post-migration
5. Monitor for issues

## Implementation Timeline

### Week 1: Crisis Resolution

- [ ] Clean up duplicate migrations
- [ ] Standardize naming conventions
- [ ] Create validation scripts
- [ ] Test on local environment

### Week 2: Management System

- [ ] Create master schema file
- [ ] Implement migration scripts
- [ ] Update development workflow
- [ ] Document new processes

### Week 3: Branching & Testing

- [ ] Establish branching strategy
- [ ] Set up staging environment
- [ ] Test complete migration sequence
- [ ] Validate Edge Functions

### Week 4: Production Deployment

- [ ] Final validation on staging
- [ ] Production migration execution
- [ ] Post-deployment monitoring
- [ ] Team training on new workflow

## Key Decision Points

### Migration File Management

- **Decision**: Use YYYYMMDDHHMMSS_description.sql format consistently
- **Reasoning**: Ensures chronological ordering and prevents timestamp conflicts

### Duplicate Resolution

- **Decision**: Keep the more complete migration file (20240618000000_create_vector_store_mappings.sql)
- **Reasoning**: Contains full RLS policies and proper indexing

### Base Schema Approach

- **Decision**: Create comprehensive initial schema file
- **Reasoning**: Enables fresh environment setup and serves as documentation

### Branching Strategy

- **Decision**: Implement GitFlow-style branching with migration-specific branches
- **Reasoning**: Isolates database changes and enables proper testing

## Risk Mitigation

### Data Loss Prevention

- Always backup before major migrations
- Test migrations on staging first
- Use IF NOT EXISTS clauses where appropriate
- Implement rollback procedures

### Deployment Safety

- Validate migrations before applying
- Use maintenance windows for major changes
- Monitor application health post-deployment
- Have rollback plan ready

### Team Coordination

- Document all migration procedures
- Train team on new workflow
- Establish code review requirements for migrations
- Use pre-commit hooks for validation

## Success Metrics

### Technical Metrics

- Zero migration conflicts
- 100% migration validation pass rate
- < 5 minute deployment time
- Zero data loss incidents

### Process Metrics

- All team members trained on new workflow
- Migration documentation up to date
- Staging environment mirrors production
- Automated validation in CI/CD

## Future Considerations

### Automation Opportunities

- Automated migration testing in CI/CD
- Database schema drift detection
- Performance impact analysis for migrations
- Automated rollback procedures

### Monitoring & Alerting

- Migration execution monitoring
- Database performance tracking
- Schema change notifications
- Error alerting for failed migrations

This plan addresses the immediate crisis while establishing long-term processes to prevent future migration issues and enable safe production deployments.
