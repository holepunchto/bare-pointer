const { afterAnimationFrame } = require('bare-animation-frame')
const { Activity, FrameGroup, Switch, View } = require('bare-ndk')

// The activity has one content view, so the tests share a root and swap what
// is inside it.
let content = null

// Views are laid out in pixels, but the pointer takes dp.
const { density } = Activity.getResources().getDisplayMetrics()

const px = (value) => Math.round(value * density)

// A dispatched point is rounded to pixels.
exports.tolerance = 1

exports.mount = async function mount(t) {
  if (content === null) {
    content = new FrameGroup()

    Activity.setContentView(content)
  }

  const root = new FrameGroup()

  content.addView(root)
  content.setFrame(root, 0, 0, px(400), px(300))

  t.teardown(() => content.removeView(root))

  await afterAnimationFrame()

  return root
}

exports.box = async function box(root, x, y, width, height) {
  const box = new FrameGroup()
  const events = []

  box.on('down', (x, y) => events.push(['down', x / density, y / density]))
  box.on('move', (x, y) => events.push(['move', x / density, y / density]))
  box.on('up', (x, y) => events.push(['up', x / density, y / density]))

  root.addView(box)
  root.setFrame(box, px(x), px(y), px(width), px(height))

  await afterAnimationFrame()

  return { view: box, events }
}

exports.toggle = async function toggle(root) {
  const toggle = new Switch()
  const changes = []

  toggle.on('checkedChanged', (checked) => changes.push(checked))

  const spec = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)

  toggle.measure(spec, spec)

  root.addView(toggle)
  root.setFrame(toggle, 0, 0, toggle.getMeasuredWidth(), toggle.getMeasuredHeight())

  await afterAnimationFrame()

  return { view: toggle, changes }
}
