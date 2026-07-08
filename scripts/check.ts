const steps = [
  ['typecheck', ['run', 'typecheck']],
  ['lint', ['run', 'lint']],
  ['test', ['test']],
  ['build', ['run', 'build']],
] as const

const bun = process.execPath

for (const [label, args] of steps) {
  console.log(`\n> ${label}`)
  const proc = Bun.spawn([bun, ...args], {
    stdout: 'inherit',
    stderr: 'inherit',
    stdin: 'inherit',
  })
  const code = await proc.exited
  if (code !== 0) {
    console.error(`\ncheck failed: ${label}`)
    process.exit(code)
  }
}

console.log('\ncheck passed')
