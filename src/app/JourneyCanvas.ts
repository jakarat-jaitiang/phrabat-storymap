import L from "leaflet"

type CanvasLifecycle = L.Canvas & {
  _ctx?: CanvasRenderingContext2D
  _redraw: () => void
}
const redraw = (L.Canvas.prototype as CanvasLifecycle)._redraw
const JourneyCanvas = L.Canvas.extend({
  _redraw(this: CanvasLifecycle) {
    if (this._ctx) redraw.call(this)
  },
})

export default JourneyCanvas
