// Initialize the local demo window after the Firestore emulator starts.
const end = Date.now() + 7 * 86400000
const fields = {
  end: { integerValue: String(end) },
  until: { timestampValue: new Date(end).toISOString() }
}
fetch('http://127.0.0.1:8080/v1/projects/demo-naiwa/databases/(default)/documents/settings/demo', {
  method: 'PATCH',
  redirect: 'error',
  headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
  body: JSON.stringify({ fields })
}).then(response => {
  if (!response.ok) throw Error('Firestore emulator returned ' + response.status)
  console.log('Local study window ready for seven days.')
}).catch(error => {
  console.error('Start the local Firestore emulator first.', error.message)
  process.exitCode = 1
})
