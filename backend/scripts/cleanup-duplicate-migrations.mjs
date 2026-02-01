// Script to clean up duplicate migrations (remove .js entries, keep .cjs)
import { register } from 'tsx/esm/api';

// Register tsx to handle TypeScript imports
register({
  extensions: ['.ts', '.tsx'],
});

// Import sequelize connection
const { sequelize } = await import('../orm.ts');

async function cleanupDuplicates() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection established\n');

    // Get all migrations
    const [results] = await sequelize.query(`
      SELECT * FROM "SequelizeMeta" 
      ORDER BY name;
    `);

    console.log('📋 Current migrations in SequelizeMeta:');
    results.forEach((row) => {
      console.log(`   ${row.name}`);
    });
    console.log(`\n   Total: ${results.length} migration(s)\n`);

    // Find duplicates (.js entries that have corresponding .cjs entries)
    const jsEntries = results.filter(r => r.name.endsWith('.js'));
    const cjsEntries = results.filter(r => r.name.endsWith('.cjs'));
    
    const duplicatesToRemove = jsEntries.filter(jsEntry => {
      const cjsName = jsEntry.name.replace('.js', '.cjs');
      return cjsEntries.some(cjsEntry => cjsEntry.name === cjsName);
    });

    if (duplicatesToRemove.length === 0) {
      console.log('✅ No duplicate migrations found. All good!\n');
      return;
    }

    console.log(`🔍 Found ${duplicatesToRemove.length} duplicate migration(s) to remove:\n`);
    duplicatesToRemove.forEach(dup => {
      console.log(`   ❌ ${dup.name} (keeping ${dup.name.replace('.js', '.cjs')})`);
    });
    console.log('');

    // Remove duplicates
    for (const dup of duplicatesToRemove) {
      await sequelize.query(`DELETE FROM "SequelizeMeta" WHERE name = '${dup.name}'`);
      console.log(`✅ Removed: ${dup.name}`);
    }

    console.log('\n✅ Cleanup complete!\n');

    // Show final state
    const [finalResults] = await sequelize.query(`
      SELECT * FROM "SequelizeMeta" 
      ORDER BY name;
    `);
    console.log('📋 Remaining migrations:');
    finalResults.forEach((row) => {
      console.log(`   ✅ ${row.name}`);
    });
    console.log(`\n   Total: ${finalResults.length} migration(s)\n`);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await sequelize.close();
  }
}

cleanupDuplicates();
