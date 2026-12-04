/**
 * A view of the platform toolkit: an `NSView`, `UIView`, `GtkWidget`, `android.view.View` or
 * `UIElement`, as wrapped by its Bare binding. A `bare-native` node can be given in its place, for
 * the view it wraps.
 */
type View = unknown

/**
 * One simulated pointer, which is a mouse on desktop platforms and a finger on mobile ones. Points
 * are in the units that layouts use on the platform, such as dp rather than pixels on Android.
 */
declare class Pointer {
  constructor()

  /** Whether the pointer is down. */
  readonly pressed: boolean

  /**
   * Press at `x`, `y` in the coordinates of `view`, which default to its middle. Resolves once the
   * press has been delivered and a frame has passed.
   */
  down(view: View, x?: number, y?: number): Promise<void>

  /** Move the pressed pointer to `x`, `y` in the coordinates of `view`. */
  move(view: View, x?: number, y?: number): Promise<void>

  /** Release the pointer where it is. */
  up(): Promise<void>

  /** Press and release at `x`, `y` in the coordinates of `view`. */
  tap(view: View, x?: number, y?: number): Promise<void>

  /** Release the pointer if it is down, and close any connection to the display server. */
  destroy(): void
}

export = Pointer
