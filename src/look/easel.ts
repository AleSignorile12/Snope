import { LinearSRGBColorSpace, WebGLRenderer, type WebGLRendererParameters } from 'three'

/** A 3D picture on a canvas of the page. Safari on iPhone sometimes refuses one canvas for good, while a new one works at once (2026-12-28: the record cabin was missing until you refreshed). Then the new one is drawn on out of sight and copied over. */
export class Easel {
  readonly renderer: WebGLRenderer
  private copy: CanvasRenderingContext2D | null = null

  constructor(private canvas: HTMLCanvasElement, options: WebGLRendererParameters) {
    try {
      this.renderer = new WebGLRenderer({ ...options, canvas })
    } catch (refused) {
      this.copy = canvas.getContext('2d')
      if (!this.copy) throw refused
      this.renderer = new WebGLRenderer({ ...options, canvas: document.createElement('canvas') })
    }
    this.renderer.outputColorSpace = LinearSRGBColorSpace
    this.renderer.setPixelRatio(1)
  }

  size(w: number, h: number) {
    this.renderer.setSize(w, h, false)
    if (!this.copy || (this.canvas.width === w && this.canvas.height === h)) return
    this.canvas.width = w
    this.canvas.height = h
  }

  /** After every picture. */
  show() {
    if (!this.copy) return
    this.copy.clearRect(0, 0, this.canvas.width, this.canvas.height)
    this.copy.drawImage(this.renderer.domElement, 0, 0)
  }

  /** Gives the graphics card its room back: phones allow only a few of these. */
  end() { this.renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext() }
}
