/// <reference types="vite/client" />

declare module 'virtual:posts' {
  import type { PostMeta } from './types/blog';
  const posts: PostMeta[];
  export default posts;
}
