const processes = [
  Bun.spawn({
    cmd: ['bun', '--watch', 'src/server/index.ts'],
    stdout: 'inherit',
    stderr: 'inherit',
  }),
  Bun.spawn({
    cmd: ['bun', 'run', 'dev:web'],
    stdout: 'inherit',
    stderr: 'inherit',
  }),
]

const stop = () => {
  for (const child of processes) {
    child.kill()
  }
}

process.on('SIGINT', () => {
  stop()
  process.exit(0)
})

process.on('SIGTERM', () => {
  stop()
  process.exit(0)
})

await Promise.race(processes.map((child) => child.exited))
stop()
