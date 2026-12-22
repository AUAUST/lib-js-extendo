/**
 * What a command states for the extension named `extension` alone, which the
 * core carries without reading.
 */
export interface Annotation {
  readonly extension: string;
  readonly data: object;
}
