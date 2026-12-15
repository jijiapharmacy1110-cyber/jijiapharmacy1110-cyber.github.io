import { appFor, withEdgeCache } from '../../src/server.js';
export const onRequest = (ctx) => withEdgeCache(ctx, () => appFor(ctx.env)(ctx.request));
