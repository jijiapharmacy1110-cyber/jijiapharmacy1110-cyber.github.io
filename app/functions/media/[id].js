import { appFor, withEdgeCache } from '../../src/server.js';
export const onRequestGet = (ctx) => withEdgeCache(ctx, () => appFor(ctx.env)(ctx.request));
