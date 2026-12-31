const { afterAnimationFrame } = require('bare-animation-frame')
const {
  Canvas,
  FocusState,
  SolidColorBrush,
  TextBox,
  ToggleSwitch,
  Window
} = require('bare-win-ui')

let window = null
let sized = false

// Input lands on whole physical pixels, which a DIP is not always a whole
// number of.
exports.tolerance = 1

exports.mount = async function mount(t) {
  if (window === null) {
    window = new Window()
    window.activate()
  }

  const root = new Canvas()

  window.content = root

  t.teardown(() => {
    window.content = null
  })

  await afterAnimationFrame()

  if (!sized) {
    await resizeClient(window, root, 400, 300)

    sized = true
  }

  return root
}

// A window can be closed but not hidden.
exports.popup = async function popup(t) {
  const window = new Window()
  const root = new Canvas()

  window.content = root
  window.activate()

  let closed = false

  const hide = () => {
    if (closed) return

    closed = true
    window.close()
  }

  t.teardown(hide)

  await afterAnimationFrame()

  await resizeClient(window, root, 400, 300)

  return { root, hide }
}

// The size of a window is in physical pixels, and the scale is only known once
// there is content.
async function resizeClient(window, root, width, height) {
  const scale = root.xamlRoot.rasterizationScale

  window.appWindow.resizeClient(Math.round(width * scale), Math.round(height * scale))

  await afterAnimationFrame()
}

// A window shown with a view already in it, with nothing awaited after.
exports.shown = function shown(t) {
  const window = new Window()
  const root = new Canvas()
  const box = place(root, 40, 30, 100, 80)

  window.content = root
  window.activate()

  t.teardown(() => window.close())

  return box
}

exports.box = async function box(root, x, y, width, height, onup) {
  const box = place(root, x, y, width, height, onup)

  await afterAnimationFrame()

  return box
}

// A panel without a background is not hit tested.
function place(root, x, y, width, height, onup) {
  const box = new Canvas()
  const events = []

  box.background = new SolidColorBrush({ a: 255, r: 200, g: 200, b: 200 })
  box.width = width
  box.height = height

  // Handled, as by an element that responds to a press. One nobody handled
  // can leave windows opened later without pointer input.
  const point = (args) => {
    const { x, y } = args.getCurrentPoint(box).position

    return [x, y]
  }

  box.on('pointerPressed', (args) => {
    events.push(['down', ...point(args)])

    args.handled = true
  })
  box.on('pointerMoved', (args) => {
    if (args.pointer.isInContact) events.push(['move', ...point(args)])
  })
  box.on('pointerReleased', (args) => {
    events.push(['up', ...point(args)])

    args.handled = true

    if (onup) onup()
  })

  Canvas.setLeft(box, x)
  Canvas.setTop(box, y)

  root.children.append(box)

  return { view: box, events }
}

exports.toggle = async function toggle(root) {
  const toggle = new ToggleSwitch()
  const changes = []

  toggle.on('toggled', () => changes.push(toggle.isOn))

  root.children.append(toggle)

  await afterAnimationFrame()

  // Only the switch at the left takes a tap, and the label beside it does not.
  return { view: toggle, changes, x: 20, y: toggle.actualHeight / 2 }
}

exports.textBox = async function textBox(root) {
  const other = new TextBox()
  const view = new TextBox()
  const events = []

  view.width = 200
  Canvas.setTop(view, 60)

  root.children.append(other)
  root.children.append(view)

  await afterAnimationFrame()

  other.focus(FocusState.Programmatic)
  view.on('gotFocus', () => events.push('focus'))

  return { view, events }
}
