import 'dotenv/config';
import readline from 'node:readline';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { provisionFirstAdmin } from '../src/services/adminProvisioning.js';

function argumentValue(name) {
  const prefix = `--${name}=`;
  const value = process.argv.find((argument) => argument.startsWith(prefix));
  return value?.slice(prefix.length);
}

function readHidden(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    return Promise.reject(new Error('Run this command in a local interactive terminal; passwords are not accepted as arguments.'));
  }

  return new Promise((resolve, reject) => {
    let value = '';
    stdout.write(prompt);
    readline.emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    stdin.resume();

    function finish(error) {
      stdin.off('keypress', onKeypress);
      stdin.setRawMode(false);
      stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    }

    function onKeypress(character, key = {}) {
      if (key.ctrl && key.name === 'c') return finish(new Error('Provisioning cancelled.'));
      if (key.name === 'return' || key.name === 'enter') return finish();
      if (key.name === 'backspace') {
        value = value.slice(0, -1);
        return;
      }
      if (!key.ctrl && !key.meta && typeof character === 'string' && character.length) value += character;
    }

    stdin.on('keypress', onKeypress);
  });
}

async function main() {
  if (process.argv.includes('--help')) {
    console.log('Usage: npm run admin:provision --workspace server [-- --username=ADMIN]');
    console.log('The password is entered twice with terminal echo disabled.');
    return;
  }

  let username = argumentValue('username');
  if (!username) {
    const prompt = createInterface({ input: stdin, output: stdout });
    username = await prompt.question('Administrator username: ');
    prompt.close();
  }

  const password = await readHidden('Administrator password (14+ characters): ');
  const confirmation = await readHidden('Confirm administrator password: ');
  if (password !== confirmation) throw new Error('The passwords did not match.');

  await provisionFirstAdmin({ username, password });
  console.log('The first administrator was provisioned.');
}

main().catch((error) => {
  console.error(`[admin-provision] ${error.message}`);
  process.exitCode = 1;
});
