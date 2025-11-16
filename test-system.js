/**
 * Simple test script to verify the ERLC Database system
 * Run with: node test-system.js
 */

const fs = require('fs').promises;
const path = require('path');

async function testSystem() {
    console.log('🧪 Testing ERLC Database System...\n');

    // Test 1: Check if all required files exist
    console.log('1. Checking file structure...');
    const requiredFiles = [
        'package.json',
        'server.js',
        '.env.example',
        'README.md',
        'data/users.json',
        'data/weapons.json',
        'data/vehicles.json',
        'data/logs.json',
        'public/index.html',
        'public/main.html',
        'public/roster.html',
        'public/weapons.html',
        'public/vehicles.html',
        'public/admin.html',
        'public/css/styles.css',
        'public/css/components.css',
        'public/js/utils.js',
        'public/js/api.js',
        'public/js/auth.js',
        'public/js/roster.js',
        'public/js/weapons.js',
        'public/js/vehicles.js',
        'public/js/admin.js',
        'backend/config/database.js',
        'backend/config/permissions.js',
        'backend/middleware/auth.js',
        'backend/middleware/validation.js',
        'backend/middleware/rateLimiter.js',
        'backend/routes/auth.js',
        'backend/routes/users.js',
        'backend/routes/weapons.js',
        'backend/routes/vehicles.js',
        'backend/routes/logs.js',
        'backend/utils/logger.js',
        'backend/utils/passwordUtils.js'
    ];

    let missingFiles = [];
    for (const file of requiredFiles) {
        try {
            await fs.access(file);
            console.log(`   ✅ ${file}`);
        } catch {
            console.log(`   ❌ ${file} (MISSING)`);
            missingFiles.push(file);
        }
    }

    if (missingFiles.length > 0) {
        console.log(`\n❌ Missing ${missingFiles.length} files`);
        return;
    }

    console.log('✅ All required files present\n');

    // Test 2: Check data files contain valid JSON
    console.log('2. Validating data files...');
    const dataFiles = ['data/users.json', 'data/weapons.json', 'data/vehicles.json', 'data/logs.json'];

    for (const file of dataFiles) {
        try {
            const content = await fs.readFile(file, 'utf8');
            JSON.parse(content);
            console.log(`   ✅ ${file} - Valid JSON`);
        } catch (error) {
            console.log(`   ❌ ${file} - Invalid JSON: ${error.message}`);
        }
    }

    // Test 3: Check package.json
    console.log('\n3. Checking package.json...');
    try {
        const packageJson = JSON.parse(await fs.readFile('package.json', 'utf8'));
        console.log(`   ✅ Name: ${packageJson.name}`);
        console.log(`   ✅ Version: ${packageJson.version}`);
        console.log(`   ✅ Dependencies: ${Object.keys(packageJson.dependencies || {}).length}`);
        console.log(`   ✅ Dev Dependencies: ${Object.keys(packageJson.devDependencies || {}).length}`);
    } catch (error) {
        console.log(`   ❌ package.json error: ${error.message}`);
    }

    // Test 4: Check initial data
    console.log('\n4. Checking initial data...');
    try {
        const users = JSON.parse(await fs.readFile('data/users.json', 'utf8'));
        console.log(`   ✅ Users: ${users.length} (Directors: ${users.filter(u => u.rank === 'Director').length})`);

        const weapons = JSON.parse(await fs.readFile('data/weapons.json', 'utf8'));
        console.log(`   ✅ Weapons: ${weapons.length}`);

        const vehicles = JSON.parse(await fs.readFile('data/vehicles.json', 'utf8'));
        console.log(`   ✅ Vehicles: ${vehicles.length}`);

        const logs = JSON.parse(await fs.readFile('data/logs.json', 'utf8'));
        console.log(`   ✅ Logs: ${logs.length}`);
    } catch (error) {
        console.log(`   ❌ Data validation error: ${error.message}`);
    }

    // Test 5: Check server.js structure
    console.log('\n5. Checking server.js...');
    try {
        const serverContent = await fs.readFile('server.js', 'utf8');
        const checks = [
            { name: 'Express import', pattern: /require\(['"]express['"]\)/ },
            { name: 'Session middleware', pattern: /express-session/ },
            { name: 'CORS middleware', pattern: /cors/ },
            { name: 'Helmet security', pattern: /helmet/ },
            { name: 'Static files', pattern: /express\.static/ },
            { name: 'API routes', pattern: /app\.use\(['"]\/api['"]/ },
            { name: 'Server listen', pattern: /app\.listen/ }
        ];

        checks.forEach(check => {
            if (check.pattern.test(serverContent)) {
                console.log(`   ✅ ${check.name}`);
            } else {
                console.log(`   ❌ ${check.name} (not found)`);
            }
        });
    } catch (error) {
        console.log(`   ❌ server.js error: ${error.message}`);
    }

    console.log('\n🎉 System validation complete!');
    console.log('\n📋 Next Steps:');
    console.log('1. Install Node.js (version 16+)');
    console.log('2. Run: npm install');
    console.log('3. Copy .env.example to .env and configure');
    console.log('4. Run: npm start');
    console.log('5. Open http://localhost:3000 in your browser');
    console.log('6. Login with: X-00A / Director123!');
    console.log('\n🔐 Default Director Accounts:');
    console.log('   X-00A (Gramps) - Password: Director123!');
    console.log('   X-00B (Zach) - Password: Director123!');
    console.log('\n⚠️  IMPORTANT: Change these passwords immediately after first login!');
}

// Run tests
testSystem().catch(console.error);
