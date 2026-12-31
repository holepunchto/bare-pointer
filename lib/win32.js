const Win32Interop = require('bare-win-ui/win32-interop')
const user32 = require('bare-user32')

const {
  GA_ROOT,
  SM_XVIRTUALSCREEN,
  SM_YVIRTUALSCREEN,
  SM_CXVIRTUALSCREEN,
  SM_CYVIRTUALSCREEN,
  INPUT_MOUSE,
  MOUSEEVENTF_MOVE,
  MOUSEEVENTF_LEFTDOWN,
  MOUSEEVENTF_LEFTUP,
  MOUSEEVENTF_ABSOLUTE,
  MOUSEEVENTF_VIRTUALDESK
} = user32.constants

module.exports = class Win32Pointer {
  constructor() {
    this._root = null
    this._content = null
    this._hovered = false
    this._onmoved = this._onmoved.bind(this)
  }

  // A view has no window to find, and no size, until its content is loaded.
  async ready(view) {
    if (view.xamlRoot === null) await new Promise((resolve) => view.once('loaded', resolve))
  }

  size(view) {
    return [view.actualWidth, view.actualHeight]
  }

  covered(view, x, y) {
    const { window, screen } = locate(view, x, y)
    const top = user32.windowFromPoint(screen.x, screen.y)

    if (top !== null && user32.getAncestor(top, GA_ROOT) === window) return false

    user32.setForegroundWindow(window)

    return true
  }

  // Until the system compositor routes input to the content of a new window,
  // Windows delivers it as window messages that XAML ignores. XAML reporting a
  // move is what shows that a press will reach it.
  hover(view, x, y) {
    const root = view.xamlRoot.content
    const content = view.getTemplateChild?.('ContentElement') ?? null

    if (root !== this._root || content !== this._content) {
      this._unwatch()
      this._watch(root, content)
    }

    this._hovered = false

    const { screen } = locate(view, x, y)

    // A move to where the cursor already is reports nothing, so the cursor first
    // moves off the point.
    this._moveTo({ x: screen.x + 1, y: screen.y })
    this._moveTo(screen)
  }

  hovered() {
    return this._hovered
  }

  down() {
    this._send({ flags: MOUSEEVENTF_LEFTDOWN })
  }

  move(view, x, y) {
    this._move(view, x, y)
  }

  up() {
    this._send({ flags: MOUSEEVENTF_LEFTUP })
  }

  destroy() {
    this._unwatch()
  }

  _watch(root, content) {
    this._root = root
    this._content = content

    root.on('pointerMoved', this._onmoved)
    if (content !== null) content.on('pointerMoved', this._onmoved)
  }

  _unwatch() {
    if (this._root !== null) this._root.off('pointerMoved', this._onmoved)
    if (this._content !== null) this._content.off('pointerMoved', this._onmoved)

    this._root = null
    this._content = null
  }

  _onmoved() {
    this._hovered = true
  }

  _move(view, x, y) {
    this._moveTo(locate(view, x, y).screen)
  }

  _moveTo(screen) {
    this._send({
      ...normalize(screen),
      flags: MOUSEEVENTF_MOVE | MOUSEEVENTF_ABSOLUTE | MOUSEEVENTF_VIRTUALDESK
    })
  }

  _send(mi) {
    const sent = user32.sendInput([{ type: INPUT_MOUSE, mi }])

    if (sent === 0) throw new Error('Input was blocked')
  }
}

function locate(view, x, y) {
  const root = view.xamlRoot
  const scale = root.rasterizationScale
  const point = view.transformToVisual(null).transformPoint(x, y)
  const window = Win32Interop.getWindowFromWindowId(root.contentIslandEnvironment.appWindowId)

  const screen = user32.clientToScreen(
    window,
    Math.round(point.x * scale),
    Math.round(point.y * scale)
  )

  return { window, screen }
}

function normalize(screen) {
  const left = user32.getSystemMetrics(SM_XVIRTUALSCREEN)
  const top = user32.getSystemMetrics(SM_YVIRTUALSCREEN)
  const width = user32.getSystemMetrics(SM_CXVIRTUALSCREEN)
  const height = user32.getSystemMetrics(SM_CYVIRTUALSCREEN)

  return {
    dx: Math.round(((screen.x - left + 0.5) * 65536) / width),
    dy: Math.round(((screen.y - top + 0.5) * 65536) / height)
  }
}
