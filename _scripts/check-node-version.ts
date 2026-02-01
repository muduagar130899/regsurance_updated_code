import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

try {
	// Read .nvmrc file.
	const nvmrcPath = path.join(__dirname, '..', '.nvmrc');
	const nvmrcContent = fs.readFileSync(nvmrcPath, 'utf8').trim();
	const requiredVersion = nvmrcContent.replace('v', '');

	// Get current Node version.
	const currentVersion = process.version.replace('v', '');

	// Parse versions.
	const [requiredMajor, requiredMinor, requiredPatch] = requiredVersion.split('.').map(Number);
	const [currentMajor, currentMinor, currentPatch] = currentVersion.split('.').map(Number);

	// Compare versions.
	const isVersionValid =
		currentMajor > requiredMajor ||
		(currentMajor === requiredMajor && currentMinor > requiredMinor) ||
		(currentMajor === requiredMajor && currentMinor === requiredMinor && currentPatch >= requiredPatch);

	if (!isVersionValid) {
		console.error('\n❌ Node.js version mismatch!');
		console.error(`   Current version: ${process.version}`);
		console.error(`   Required version: v${nvmrcContent}`);
		console.error('\n   Kindly run: nvm use OR nvm install <version>');
		console.error(`   Example: nvm install ${requiredVersion}\n`);
		process.exit(1);
	}
} catch (error) {
	// If .nvmrc doesn't exist, just warn but don't fail.
	if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
		console.warn('⚠️  Warning: .nvmrc file not found');
	} else {
		const errorMessage =
			error && typeof error === 'object' && 'message' in error ? error.message : String(error);

		console.error('Error checking Node version:', errorMessage);
		process.exit(1);
	}
}
