/**
 * Loaded into programs that know nothing about us (Vite), with `node --import`. They end when told
 * to, and also when the script that started them disappears without a word: killed from the task
 * manager, or by a crash. Otherwise they would keep their port and be in the way of the next start.
 */
process.on('message', (m) => { if (m === 'shutdown') process.exit(0); });
process.on('disconnect', () => process.exit(0));
