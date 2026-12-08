// Hidden terminal input for secrets: shows * per character, never echoes the value.
export function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process
    if (!stdin.isTTY) return reject(new Error('Run this in an interactive terminal (PowerShell or Command Prompt).'))
    stdout.write(prompt)
    let value = ''
    stdin.setRawMode(true)
    stdin.resume()
    stdin.setEncoding('utf8')
    const onData = chunk => {
      for (const char of chunk) {
        if (char === '\u0003') { cleanup(); stdout.write('\n'); process.exit(130) } // Ctrl+C
        if (char === '\r' || char === '\n') { cleanup(); stdout.write('\n'); return resolve(value.trim()) }
        if (char === '\u007f' || char === '\b') { if (value) { value = value.slice(0, -1); stdout.write('\b \b') } continue }
        if (char >= ' ') { value += char; stdout.write('*') }
      }
    }
    const cleanup = () => { stdin.setRawMode(false); stdin.pause(); stdin.off('data', onData) }
    stdin.on('data', onData)
  })
}
