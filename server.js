/**
 * Ateliê Sagrado ERP - Entry File de Inicialização
 */
import { spawn } from 'child_process';
process.env.NODE_ENV = process.env.NODE_ENV || 'production';
const isWin = process.platform === 'win32';
const npxCmd = isWin ? 'npx.cmd' : 'npx';
const child = spawn(npxCmd, ['tsx', 'server.ts'], { 
  stdio: 'inherit', 
  shell: true,
  env: process.env 
});
child.on('exit', (code) => process.exit(code || 0));

