/**
 * Ends the navigator from any prompt, its person having ended the input.
 */
export class NavigatorLeft extends Error {
  override readonly name = "NavigatorLeft";

  constructor() {
    super("The navigator was left");
  }
}
