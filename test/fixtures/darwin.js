const { afterAnimationFrame } = require('bare-animation-frame')
const { Control, Switch, View, Window } = require('bare-app-kit')

// Flipped, so that frames and points are from the top left as on the other
// platforms.
class FlippedView extends View {
  get flipped() {
    return true
  }
}

function view(x, y, width, height) {
  return new FlippedView(x, y, width, height)
}

function open(styleMask) {
  return new Window(0, 0, 400, 300, styleMask, Window.BackingStoreType.Buffered, false)
}

let window = null

exports.tolerance = 0

exports.mount = async function mount(t) {
  if (window === null) {
    window = open(0)
    window.makeKeyAndOrderFront()
  }

  const root = view(0, 0, 400, 300)

  window.contentView = root

  t.teardown(() => {
    window.contentView = view(0, 0, 400, 300)
  })

  await afterAnimationFrame()

  return root
}

// Titled, so that it can become key as the windows of an application can.
exports.popup = async function popup(t) {
  const window = open(Window.StyleMask.Titled)
  const root = view(0, 0, 400, 300)

  window.contentView = root
  window.makeKeyAndOrderFront()

  t.teardown(() => window.close())

  await afterAnimationFrame()

  return { root, hide: () => window.orderOut() }
}

exports.box = async function box(root, x, y, width, height, onup) {
  const box = view(x, y, width, height)
  const events = []

  box.on('mouseDown', (event) => events.push(['down', ...at(box, event)]))
  box.on('mouseDragged', (event) => events.push(['move', ...at(box, event)]))
  box.on('mouseUp', (event) => {
    events.push(['up', ...at(box, event)])

    if (onup) onup()
  })

  root.addSubview(box)

  await afterAnimationFrame()

  return { view: box, events }
}

exports.toggle = async function toggle(root) {
  const toggle = new Switch()
  const changes = []

  toggle.sizeToFit()
  toggle.on('change', () => changes.push(toggle.state === Control.StateValue.On))

  root.addSubview(toggle)

  await afterAnimationFrame()

  return { view: toggle, changes }
}

function at(view, event) {
  const { x, y } = event.locationInWindow
  const point = view.convertPointFromView(x, y, null)

  return [point.x, point.y]
}
