type Kind = 'offer' | 'answer'

function prefix(type: Kind) {
  return type === 'offer' ? 'YATZY1-I:' : 'YATZY1-S:'
}

export async function encode({ type, sdp }: { type: Kind; sdp: string }) {
  const compressed = new Blob([sdp]).stream().pipeThrough(new CompressionStream('deflate'))
  const bytes = new Uint8Array(await new Response(compressed).arrayBuffer())
  return prefix(type) + btoa(String.fromCharCode(...bytes))
}

export async function decode(code: string, type: Kind): Promise<RTCSessionDescriptionInit> {
  const clean = code.trim()
  const tag = prefix(type)
  if (!clean.startsWith(tag) || clean.length > 16000) throw Error('Feil kode')
  const bytes = Uint8Array.from(atob(clean.slice(tag.length)), c => c.charCodeAt(0))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let sdp = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    sdp += decoder.decode(value, { stream: true })
    if (sdp.length > 32000) {
      await reader.cancel()
      throw Error('Koden er for lang')
    }
  }
  return { type, sdp: sdp + decoder.decode() }
}

export type LinkEvents = {
  open: () => void
  message: (value: unknown) => void
  failed: (reason: string) => void
}

export function createLink(events: LinkEvents) {
  const pc = new RTCPeerConnection({ iceServers: [] })
  const channel = pc.createDataChannel('yatzy', { negotiated: true, id: 0 })
  const stopped = new AbortController()
  let deadline: number | undefined

  function close() {
    stopped.abort()
    window.clearTimeout(deadline)
    channel.close()
    pc.close()
  }

  function fail(reason = 'Forbindelsen ble brutt. Koble til på nytt.') {
    if (stopped.signal.aborted) return
    close()
    events.failed(reason)
  }

  channel.onclose = channel.onerror = () => fail()
  pc.onconnectionstatechange = () => {
    if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) fail()
  }
  channel.onopen = () => {
    window.clearTimeout(deadline)
    if (!stopped.signal.aborted) events.open()
  }
  channel.onmessage = event => {
    if (stopped.signal.aborted) return
    if (typeof event.data !== 'string' || event.data.length > 16000) return fail('Ugyldig spillmelding.')
    let message: unknown
    try {
      message = JSON.parse(event.data)
    } catch {
      return fail('Ugyldig spillmelding.')
    }
    events.message(message)
  }

  async function local(type: Kind) {
    const description = type === 'offer' ? await pc.createOffer() : await pc.createAnswer()
    await pc.setLocalDescription(description)
    if (pc.iceGatheringState !== 'complete') {
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => reject(Error('Finner ikke nettverket.')), 10000)
        stopped.signal.onabort = () => {
          window.clearTimeout(timeout)
          reject(Error('Avbrutt'))
        }
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') {
            window.clearTimeout(timeout)
            resolve()
          }
        }
      })
    }
    const sdp = pc.localDescription?.sdp
    if (!sdp?.includes('a=candidate:')) throw Error('Ingen lokal forbindelse.')
    return encode({ type, sdp })
  }

  return {
    close,
    offer: () => local('offer'),
    async answer(code: string) {
      await pc.setRemoteDescription(await decode(code, 'offer'))
      return local('answer')
    },
    async connect(code: string) {
      await pc.setRemoteDescription(await decode(code, 'answer'))
      if (channel.readyState !== 'open') {
        deadline = window.setTimeout(() => fail('Ingen kontakt. Sjekk at begge er på samme Wi-Fi uten gjesteisolasjon.'), 20000)
      }
    },
    send(message: object) {
      if (channel.readyState !== 'open') return fail()
      try {
        channel.send(JSON.stringify(message))
      } catch {
        fail()
      }
    },
  }
}
