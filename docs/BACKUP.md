# Backup & restore

## Backup

```bash
pg_dump $DATABASE_URL > backup.sql
```

## Restore

```bash
psql $DATABASE_URL < backup.sql
```

Run `npx prisma migrate deploy` after restore if schema changed.
