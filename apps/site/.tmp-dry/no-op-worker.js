// ../../node_modules/.pnpm/wrangler@4.171.1_@types+node@24.19.2_vitest@3.2.7_@types+debug@4.1.13_@types+node@24.19_64d82c00577f80a650d2fbce31ace4bf/node_modules/wrangler/templates/no-op-worker.js
var no_op_worker_default = {
  fetch() {
    return new Response("Not found", {
      status: 404,
      headers: {
        "Content-Type": "text/html"
      }
    });
  }
};
export {
  no_op_worker_default as default
};
//# sourceMappingURL=no-op-worker.js.map
