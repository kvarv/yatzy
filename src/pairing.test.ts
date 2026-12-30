import { expect, test } from 'vitest'
import { decode, encode } from './pairing'

test('manual pairing carries a complete local description and distinguishes invitation from reply', async () => {
  const sdp = 'v=0\r\na=candidate:1 1 udp 2122260223 test.local 53299 typ host\r\n'
  const offer = await encode({ type: 'offer', sdp })
  expect(await decode(` ${offer}\n`, 'offer')).toEqual({ type: 'offer', sdp })
  await expect(decode(offer, 'answer')).rejects.toThrow()
  await expect(decode('ikke en Yatzy-kode', 'offer')).rejects.toThrow()
})
