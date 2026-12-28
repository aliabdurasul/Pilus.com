// SERVER-ONLY: programmatic Turkish ad-text overlay.
//
// Turkish campaign text is NEVER drawn by the AI image model (hallucination
// risk for prices/campaigns). This module composites a typographic overlay
// onto the base image: satori renders the layout to SVG with text as embedded
// vector paths (bundled Inter font — no system-font dependency), then sharp
// rasterizes and composites it. Formats: 1:1 (1080x1080), 4:5 (1080x1350).

import satori from 'satori'
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'

export type AdFormat = '1:1' | '4:5'

export const AD_FORMAT_SIZES: Record<AdFormat, { width: number; height: number }> = {
  '1:1': { width: 1080, height: 1080 },
  '4:5': { width: 1080, height: 1350 },
}

export interface AdCreativeText {
  title: string
  priceText?: string
  discountText?: string
  brandName?: string
}

const CORAL = '#E8503A'
const WARM_DARK = 'rgba(36,35,33,0.94)'
const WARM_DARK_SOFT = 'rgba(36,35,33,0)'

function readFont(file: string): Buffer {
  return fs.readFileSync(path.join(process.cwd(), 'src', 'assets', 'fonts', file))
}

type SatoriFont = Parameters<typeof satori>[1] extends { fonts?: infer F } ? F : never

let fontCache: SatoriFont | null = null
function getFonts() {
  if (!fontCache) {
    fontCache = [{ name: 'Inter', data: readFont('Inter-Variable.ttf'), weight: 400 }]
  }
  return fontCache
}

interface SatoriDiv {
  type: string
  props: {
    style: Record<string, string | number>
    children?: unknown
  }
}

function div(style: Record<string, string | number>, children?: unknown): SatoriDiv {
  return { type: 'div', props: { style, children } }
}

/** Builds the full-canvas text overlay as an SVG via satori (text → paths). */
async function buildOverlaySvg(text: AdCreativeText, format: AdFormat): Promise<{ svg: string; width: number; height: number }> {
  const { width, height } = AD_FORMAT_SIZES[format]
  const pad = Math.round(width * 0.06)

  const children: SatoriDiv[] = []

  if (text.discountText) {
    children.push(
      div(
        {
          display: 'inline-flex',
          backgroundColor: CORAL,
          color: '#FFFFFF',
          borderRadius: '9999px',
          padding: '10px 24px',
          fontSize: Math.round(width * 0.032),
          fontWeight: 700,
          marginBottom: '16px',
          width: 'fit-content',
        },
        text.discountText
      )
    )
  }

  children.push(
    div(
      {
        color: '#FFFFFF',
        fontSize: Math.round(width * 0.055),
        fontWeight: 700,
        lineHeight: 1.15,
      },
      text.title
    )
  )

  if (text.priceText) {
    children.push(
      div(
        {
          display: 'inline-flex',
          backgroundColor: CORAL,
          color: '#FFFFFF',
          borderRadius: '9999px',
          padding: `${Math.round(width * 0.02)}px ${Math.round(width * 0.05)}px`,
          fontSize: Math.round(width * 0.045),
          fontWeight: 700,
          marginTop: '18px',
          width: 'fit-content',
        },
        text.priceText
      )
    )
  }

  // Plain-object element tree (satori's documented data shape); the cast is
  // needed because satori's TS signature expects a React element.
  const overlayElement: any = div(
    {
      width: `${width}px`,
      height: `${height}px`,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'flex-end',
      padding: `${pad}px`,
      backgroundImage: `linear-gradient(to top, ${WARM_DARK} 40%, ${WARM_DARK_SOFT})`,
      position: 'relative',
      ...(text.brandName
        ? {}
        : {}),
    },
    children
  )

  // Brand name uses absolute positioning at the top-right.
  if (text.brandName) {
    overlayElement.props.children = [
      ...children,
      div(
        {
          position: 'absolute',
          top: `${Math.round(height * 0.06)}px`,
          right: `${pad}px`,
          color: 'rgba(255,255,255,0.94)',
          fontSize: Math.round(width * 0.026),
          fontWeight: 600,
          letterSpacing: '0.04em',
        },
        text.brandName
      ),
    ]
  }

  const svg = await satori(overlayElement as unknown as Parameters<typeof satori>[0], {
    width,
    height,
    fonts: getFonts(),
  })

  return { svg, width, height }
}

/**
 * Composites the campaign text overlay onto the base image and returns the
 * final ad creative as PNG in the requested format. The base image is
 * cover-cropped to the format; Turkish text sits on a warm dark gradient
 * band for guaranteed readability.
 */
export async function renderAdCreative(
  baseImage: Buffer,
  text: AdCreativeText,
  format: AdFormat = '1:1'
): Promise<{ data: Buffer; width: number; height: number }> {
  const { svg } = await buildOverlaySvg(text, format)
  const overlayPng = await sharp(Buffer.from(svg)).png().toBuffer()

  const { width, height } = AD_FORMAT_SIZES[format]
  const baseResized = await sharp(baseImage)
    .resize(width, height, { fit: 'cover', position: 'centre' })
    .toBuffer()

  const data = await sharp(baseResized)
    .composite([{ input: overlayPng, blend: 'over' }])
    .png({ compressionLevel: 8 })
    .toBuffer()

  return { data, width, height }
}

/** Renders ONLY the text overlay (transparent background) — for previews. */
export async function renderTextOverlayPng(
  text: AdCreativeText,
  format: AdFormat = '1:1'
): Promise<Buffer> {
  const { svg } = await buildOverlaySvg(text, format)
  return sharp(Buffer.from(svg)).png().toBuffer()
}
