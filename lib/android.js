const NDKActivity = require('bare-ndk/activity')
const NDKMotionEvent = require('bare-ndk/motion-event')
const SystemClock = require('bare-ndk/system-clock')

const { ACTION_DOWN, ACTION_MOVE, ACTION_UP } = NDKMotionEvent

module.exports = class AndroidPointer {
  constructor() {
    this._root = null
    this._downTime = 0
    this._x = 0
    this._y = 0
  }

  size(view) {
    const density = this._density()

    return [view.getWidth() / density, view.getHeight() / density]
  }

  down(view, x, y) {
    this._downTime = SystemClock.uptimeMillis()
    this._dispatch(ACTION_DOWN, view, x, y)
  }

  move(view, x, y) {
    this._dispatch(ACTION_MOVE, view, x, y)
  }

  up() {
    this._send(ACTION_UP)
  }

  destroy() {}

  _dispatch(action, view, x, y) {
    const root = view.getRootView()
    const [hereX, hereY] = view.getLocationInWindow()
    const [thereX, thereY] = root.getLocationInWindow()
    const density = this._density()

    this._root = root
    this._x = hereX - thereX + x * density
    this._y = hereY - thereY + y * density

    this._send(action)
  }

  _density() {
    return NDKActivity.getResources().getDisplayMetrics().density
  }

  _send(action) {
    const event = NDKMotionEvent.obtain(
      this._downTime,
      SystemClock.uptimeMillis(),
      action,
      this._x,
      this._y,
      0
    )

    try {
      this._root.dispatchTouchEvent(event)
    } finally {
      event.recycle()
    }
  }
}
