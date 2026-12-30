/**
 * Says why a value is refused, or `undefined` to accept it.
 */
export type Refuse<Value> = (value: Value) => Promise<string | undefined>;
