/**
 * What introduces the overview of the commands of `program` below the listed
 * ones, naming a call that forwarding commands do not receive.
 *
 * @pure
 */
export function describeDeeperCommands(program: string): {
  readonly label: string;
  readonly note: string;
} {
  return {
    label: "deeper commands",
    note: `in overview, options left out; full contract: ${program} <group path> --help`,
  };
}
