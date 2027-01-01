// A thread of field.ts. Threads do not take over the loader for TypeScript from the command line, so it is asked for here.
import { parentPort } from 'node:worker_threads';
import { register } from 'tsx/esm/api';

register();
const waiting = [], hold = (f) => waiting.push(f);
parentPort.on('message', hold);
const { fieldFight } = await import('./field.ts');
parentPort.off('message', hold);
const play = (f) => { parentPort.postMessage(fieldFight(f)); };
parentPort.on('message', play);
waiting.splice(0).forEach(play);
