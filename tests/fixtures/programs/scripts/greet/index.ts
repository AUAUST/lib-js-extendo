import { command, getRunContext, program } from "@auaust/extendo";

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
