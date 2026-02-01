import { ChildProcess, spawn } from 'child_process';
import fs from 'fs';
import esbuild, { BuildOptions, BuildResult, PluginBuild } from 'esbuild';

const console_color = {
	amber: '\x1b[33m%s\x1b[0m',
	green: '\x1b[32m%s\x1b[0m',
	red: '\x1b[31m%s\x1b[0m'
};

// Read command-line arguments.
const commandLineArgs = process.argv.slice( 2 );
const shouldWatch = commandLineArgs.includes( '--watch' ); // Check if --watch is passed.
const shouldClean = commandLineArgs.includes( '--clean' ); // Check if --clean is passed.

let serverProcess: ChildProcess | null = null;
let isRestarting = false; // Flag to prevent concurrent restarts

const buildConfig: BuildOptions = {
	bundle: true,
	entryPoints: [ './src/index.ts' ],
	format: 'cjs',
	keepNames: true,
	minify: true,
	outdir: 'dist',
	platform: 'node',
	external: ['aws-sdk'],
	plugins: [
		{
			name: 'rebuild-notify',
			setup ( build: PluginBuild ): void {
				build.onStart( () => {
					if ( serverProcess ) {
						console.log( console_color.amber, '🔄 Rebuilding project...' );
					} else {
						console.log( console_color.amber, '🛠  Building project...' );
					}
				} );

				build.onEnd( ( result: BuildResult ) => {
					if ( result.errors.length > 0 ) {
						console.error( console_color.red, `❌ Build failed with ${ result.errors.length } errors.` );

						return;
					}

					console.log( console_color.green, '🎉 Build succeeded...' );

					// Copy dictionary files to dist directory
					copyDictionaryFiles();

					if ( shouldWatch ) {
						restart_server();
					}
				} );
			}
		}
	],
	sourcemap: true
};

/**
 * Copies dictionary files to dist directory
 */
function copyDictionaryFiles (): void {
	try {
		const dictPath = require.resolve('dictionary-en-us');
		const dictDir = dictPath.replace('/index.js', '');
		const distDir = 'dist';
		
		// Copy .aff and .dic files
		const filesToCopy = ['index.aff', 'index.dic'];
		
		for (const file of filesToCopy) {
			const sourcePath = `${dictDir}/${file}`;
			const destPath = `${distDir}/${file}`;
			
			if (fs.existsSync(sourcePath)) {
				fs.copyFileSync(sourcePath, destPath);
				console.log(`📁 Copied ${file} to dist directory`);
			}
		}
	} catch (error) {
		console.warn('⚠️  Could not copy dictionary files:', error);
	}
}

/**
 * Restarts this server if it is already running.
 */
function restart_server (): void {
	const serverFile = 'dist/index.js';

	if ( ! fs.existsSync( serverFile ) ) {
		console.error( console_color.red, `❌ Server file ${ serverFile } not found!` );

		return;
	}

	// Prevent concurrent restarts
	if ( isRestarting ) {
		console.log( console_color.amber, '⏳ Restart already in progress, skipping...' );
		return;
	}

	if ( serverProcess ) {
		isRestarting = true;
		console.log( console_color.amber, '🛑 Stopping server...' );
		
		// Store reference to process to kill
		const processToKill = serverProcess;
		serverProcess = null;
		
		// Try graceful shutdown first
		processToKill.kill( 'SIGTERM' );
		
		// Force kill timeout
		const forceKillTimeout = setTimeout( () => {
			if ( processToKill.exitCode === null ) {
				console.log( console_color.amber, '⚠️  Force killing server process...' );
				processToKill.kill( 'SIGKILL' );
			}
		}, 2000 );
		
		// Wait for process to exit, then start new server
		processToKill.once( 'exit', () => {
			clearTimeout( forceKillTimeout );
			console.log( console_color.green, '✅ Server stopped, starting new instance...' );
			isRestarting = false;
			setTimeout( start_server, 500 ); // Small delay to ensure port is released
		} );
	} else {
		start_server();
	}
}

/**
 * Starts this server process.
 */
function start_server (): void {
	// Prevent multiple instances from starting
	if ( serverProcess ) {
		console.log( console_color.amber, '⚠️  Server already running, skipping start...' );
		return;
	}

	console.log( '🚀 Starting server...\n' );
	serverProcess = spawn( 'node', [ 'dist/index.js' ], { stdio: 'inherit' } );

	serverProcess.on( 'exit', ( code: number ) => {
		serverProcess = null;
		if ( code !== 0 && code !== null ) {
			console.log( console_color.amber, `⚠️  Server exited with code ${ code }` );
		}
	} );

	serverProcess.on( 'error', ( err: Error ) => {
		console.error( console_color.red, '❌ Server process error:', err );
		serverProcess = null;
		// Don't auto-retry on port conflicts - let the user fix it manually
		if ( err.message.includes( 'EADDRINUSE' ) ) {
			console.error( console_color.red, '❌ Port is already in use. Please stop the existing process or change the PORT in .env' );
		}
	} );
}

/**
 * Builds this project using esbuild.
 */
async function build_project (): Promise<void> {
	try {
		const ctx = await esbuild.context( buildConfig );

		if ( shouldWatch ) {
			console.log( '👀 Watching for changes...' );
			await ctx.watch();
		} else {
			await ctx.rebuild();
			process.exit( 0 ); // Exit after build if not watching.
		}
	} catch ( error ) {
		console.error( console_color.red, '🚨 Build failed:', error );
		process.exit( 1 );
	}
}

build_project();
