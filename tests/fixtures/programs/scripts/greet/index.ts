import { command, getRunContext, program } from "#core";

export default program({
  root: command({
    name: "hello",
    action() {
      return Promise.resolve(() => {
        getRunContext().reporter.log("greeted");
      });
    },
  }),
});
