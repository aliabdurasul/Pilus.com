import { describe, expect, it } from 'vitest'
import {
  buildStoragePath,
  detectMediaTypeFromBytes,
  isValidStoragePath,
  MEDIA_ERRORS,
  MEDIA_LIMITS,
  sanitizeFilename,
  validateMediaFile,
  type DetectedMedia,
} from './media'

const UUID = '123e4567-e89b-12d3-a456-426614174000'
const WS_ID = '9a7b1c2d-3e4f-5a6b-7c8d-9e0f1a2b3c4d'

describe('detectMediaTypeFromBytes — magic byte sniffing', () => {
  it('detects JPEG (FF D8 FF)', () => {
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46])
    expect(detectMediaTypeFromBytes(bytes)).toEqual({
      mimeType: 'image/jpeg',
      mediaType: 'image',
      extension: 'jpg',
    })
  })

  it('detects PNG signature', () => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])
    expect(detectMediaTypeFromBytes(bytes)?.mimeType).toBe('image/png')
  })

  it('detects WebP (RIFF....WEBP)', () => {
    const bytes = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50,
    ])
    expect(detectMediaTypeFromBytes(bytes)?.mimeType).toBe('image/webp')
  })

  it('detects MP4 (ftyp + isom brand)', () => {
    const bytes = new Uint8Array([
      0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00,
    ])
    const detected = detectMediaTypeFromBytes(bytes)
    expect(detected?.mimeType).toBe('video/mp4')
    expect(detected?.extension).toBe('mp4')
  })

  it('detects MOV (ftyp + qt brand)', () => {
    const bytes = new Uint8Array([
      0x00, 0x00, 0x00, 0x14, 0x66, 0x74, 0x79, 0x70, 0x71, 0x74, 0x20, 0x20, 0x00,
    ])
    const detected = detectMediaTypeFromBytes(bytes)
    expect(detected?.mimeType).toBe('video/quicktime')
    expect(detected?.extension).toBe('mov')
  })

  it('rejects unknown ftyp brand', () => {
    const bytes = new Uint8Array([
      0x00, 0x00, 0x00, 0x14, 0x66, 0x74, 0x79, 0x70, 0x78, 0x79, 0x7a, 0x7a, 0x00,
    ])
    expect(detectMediaTypeFromBytes(bytes)).toBeNull()
  })

  it('rejects non-media content (text)', () => {
    const bytes = new Uint8Array('hello world'.split('').map((c) => c.charCodeAt(0)))
    expect(detectMediaTypeFromBytes(bytes)).toBeNull()
  })

  it('rejects empty input', () => {
    expect(detectMediaTypeFromBytes(new Uint8Array(0))).toBeNull()
  })

  it('rejects truncated signatures', () => {
    expect(detectMediaTypeFromBytes(new Uint8Array([0xff, 0xd8]))).toBeNull()
  })
})

describe('validateMediaFile — size and type limits', () => {
  const jpeg: DetectedMedia = { mimeType: 'image/jpeg', mediaType: 'image', extension: 'jpg' }
  const mp4: DetectedMedia = { mimeType: 'video/mp4', mediaType: 'video', extension: 'mp4' }

  it('accepts a valid small image', () => {
    expect(validateMediaFile(1024, jpeg)).toEqual({ ok: true })
  })

  it('accepts an image at exactly the 10 MB limit', () => {
    expect(validateMediaFile(MEDIA_LIMITS.image.maxBytes, jpeg)).toEqual({ ok: true })
  })

  it('rejects an image over 10 MB', () => {
    const result = validateMediaFile(MEDIA_LIMITS.image.maxBytes + 1, jpeg)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBe(MEDIA_ERRORS.imageTooLarge)
  })

  it('accepts a video at exactly the 50 MB limit', () => {
    expect(validateMediaFile(MEDIA_LIMITS.video.maxBytes, mp4)).toEqual({ ok: true })
  })

  it('rejects a video over 50 MB', () => {
    const result = validateMediaFile(MEDIA_LIMITS.video.maxBytes + 1, mp4)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBe(MEDIA_ERRORS.videoTooLarge)
  })

  it('rejects empty files', () => {
    const result = validateMediaFile(0, jpeg)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBe(MEDIA_ERRORS.empty)
  })

  it('rejects negative sizes', () => {
    expect(validateMediaFile(-5, jpeg).ok).toBe(false)
  })

  it('rejects undetected types', () => {
    const result = validateMediaFile(1024, null)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBe(MEDIA_ERRORS.unsupported)
  })
})

describe('sanitizeFilename', () => {
  it('strips path traversal components', () => {
    expect(sanitizeFilename('../../etc/passwd')).toBe('passwd')
    expect(sanitizeFilename('C:\\Users\\test\\foto.png')).toBe('foto.png')
    expect(sanitizeFilename('..\\..\\secret.jpg')).toBe('secret.jpg')
  })

  it('removes control and reserved characters', () => {
    expect(sanitizeFilename('urün\t\0resmi?.png')).toBe('urünresmi.png')
    expect(sanitizeFilename('a<b>:c|"d*e.png')).toBe('abcde.png')
  })

  it('trims leading dots and collapses whitespace', () => {
    expect(sanitizeFilename('   ..foto   urun.png  ')).toBe('foto urun.png')
  })

  it('falls back when nothing remains', () => {
    expect(sanitizeFilename('../../')).toBe('dosya')
    expect(sanitizeFilename('')).toBe('dosya')
    expect(sanitizeFilename(undefined as unknown as string)).toBe('dosya')
  })

  it('caps extreme lengths to the last 120 characters', () => {
    const long = `${'a'.repeat(200)}.jpg`
    expect(sanitizeFilename(long).length).toBeLessThanOrEqual(120)
  })
})

describe('buildStoragePath / isValidStoragePath', () => {
  it('builds a user/workspace-scoped path', () => {
    expect(buildStoragePath(UUID, WS_ID, 'jpg', 'abc')).toBe(`${UUID}/${WS_ID}/abc.jpg`)
  })

  it('accepts a valid, user-owned path', () => {
    expect(isValidStoragePath(`${UUID}/${WS_ID}/${UUID}.png`, UUID)).toBe(true)
  })

  it('rejects paths owned by another user', () => {
    expect(isValidStoragePath(`${UUID}/${WS_ID}/${UUID}.png`, 'other-user')).toBe(false)
  })

  it('rejects traversal attempts', () => {
    expect(isValidStoragePath(`${UUID}/../${UUID}.png`, UUID)).toBe(false)
    // Encoded traversal still contains a literal ".." sequence.
    expect(isValidStoragePath(`${UUID}/${WS_ID}/..%2fetc.png`, UUID)).toBe(false)
  })

  it('rejects disallowed extensions and wrong segment counts', () => {
    expect(isValidStoragePath(`${UUID}/${WS_ID}/${UUID}.exe`, UUID)).toBe(false)
    expect(isValidStoragePath(`${UUID}/${UUID}.png`, UUID)).toBe(false)
    expect(isValidStoragePath(`${UUID}/${WS_ID}/sub/${UUID}.png`, UUID)).toBe(false)
  })

  it('rejects empty and oversized paths', () => {
    expect(isValidStoragePath('', UUID)).toBe(false)
    expect(isValidStoragePath(`a/${'b'.repeat(600)}/x.png`, UUID)).toBe(false)
  })
})
