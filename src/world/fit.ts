import { INTERNAL_HEIGHT, type Stage } from './stage'

/** Sizes the stage to a box in CSS pixels. Whole-number scaling keeps every pixel and dot the same size. */
export function fit(stage: Stage, canvas: HTMLCanvasElement, width: number, height: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = Math.max(1, Math.round(width * dpr))
  const h = Math.max(1, Math.round(height * dpr))
  const scale = Math.max(1, Math.round(Math.min(h / INTERNAL_HEIGHT, w / 280)))
  const iw = Math.ceil(w / scale)
  const ih = Math.ceil(h / scale)
  stage.setSize(iw, ih, scale)
  canvas.style.width = `${(iw * scale) / dpr}px`
  canvas.style.height = `${(ih * scale) / dpr}px`
}
